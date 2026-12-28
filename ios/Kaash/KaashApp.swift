import AppIntents
import CoreHaptics
import JavaScriptCore
import LocalAuthentication
import SwiftUI
import UIKit
import UserNotifications
import WebKit

@main
struct KaashApp: App {
    @Environment(\.scenePhase) private var phase
    @StateObject private var lock = Lock()

    // Also runs when the Mac starts the app in the background after renewing it.
    init() {
        UNUserNotificationCenter.current().delegate = Taps.shared
        Expiry.remind()
        Plan.soon()
    }

    var body: some Scene {
        WindowGroup {
            ZStack {
                KaashView().ignoresSafeArea()
                if lock.on { LockView(lock: lock).transition(.asymmetric(insertion: .identity, removal: .scale(scale: 1.12).combined(with: .opacity))) }
            }
        }
        .onChange(of: lock.on) { TopBar.locked = $0 }
        .onChange(of: phase) { now in
            if now == .background { lock.close() }
            guard now == .active else { return }
            lock.ask()
            UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in
                Expiry.remind()
                Plan.soon()
            }
        }
    }
}

/// The clock and battery at the top of the screen: white over the page's green top part, and
/// following the theme elsewhere. SwiftUI has no setting for this, so the window's controller answers here.
@MainActor
enum TopBar {
    static var overGreen = false { didSet { update() } }
    static var locked = true { didSet { update() } }
    private static var ready = false

    static var style: UIStatusBarStyle { overGreen && !locked ? .lightContent : .default }

    static func update() {
        guard let root = UIApplication.shared.connectedScenes.compactMap({ ($0 as? UIWindowScene)?.windows.first?.rootViewController }).first else { return }
        if !ready {
            ready = true
            let style: @convention(block) (AnyObject) -> Int = { _ in MainActor.assumeIsolated { TopBar.style.rawValue } }
            let child: @convention(block) (AnyObject) -> AnyObject? = { _ in nil }
            class_replaceMethod(type(of: root), #selector(getter: UIViewController.preferredStatusBarStyle), imp_implementationWithBlock(style), "q@:")
            class_replaceMethod(type(of: root), #selector(getter: UIViewController.childForStatusBarStyle), imp_implementationWithBlock(child), "@@:")
        }
        UIView.animate(withDuration: 0.2) { root.setNeedsStatusBarAppearanceUpdate() }
    }
}

/// Covers the app until Face ID, or the iPhone passcode, says it is the owner. It closes again
/// each time the app leaves the screen.
@MainActor
final class Lock: ObservableObject {
    @Published private(set) var on = true
    /// Face ID was asked and did not open the app, so offer the button.
    @Published private(set) var waiting = false
    private var asked = false, asking = false

    func close() { on = true; asked = false; waiting = false }

    /// The Face ID panel itself makes the app inactive and active again, so ask by itself only once.
    func ask() {
        guard on, !asked else { return }
        asked = true
        open()
    }

    func open() {
        guard on, !asking else { return }
        let owner = LAContext()
        var problem: NSError?
        guard owner.canEvaluatePolicy(.deviceOwnerAuthentication, error: &problem) else {
            // Without a passcode the iPhone has nothing to check against: don't shut the user out.
            if problem?.code == LAError.passcodeNotSet.rawValue { on = false } else { waiting = true }
            return
        }
        if ProcessInfo.processInfo.arguments.contains("-check") { print("KAASH lock: asking, Face ID \(owner.biometryType == .faceID)") }
        asking = true
        waiting = false
        owner.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "Open your money records") { ok, _ in
            Task { @MainActor in
                self.asking = false
                guard ok else { self.waiting = self.asked; return }
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                withAnimation(.easeOut(duration: 0.28)) { self.on = false }
            }
        }
    }
}

/// The first thing the user sees: the banknote rosette, the coin and the name, with room in the
/// middle for the Face ID panel. The button shows only when Face ID was cancelled or failed.
struct LockView: View {
    @ObservedObject var lock: Lock
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.colorScheme) private var scheme
    @State private var turning = false
    @State private var arrived = false

    private var light: Bool { scheme == .light }
    private var ink: Color { light ? Color(red: 0.078, green: 0.094, blue: 0.106) : Color(red: 0.965, green: 0.953, blue: 0.89) }
    private var line: Color { light ? Color(red: 0.051, green: 0.353, blue: 0.251).opacity(0.2) : gold.opacity(0.32) }
    private var back: [Color] {
        light ? [.white, Color(red: 0.98, green: 0.984, blue: 0.988), Color(red: 0.957, green: 0.961, blue: 0.969)]
            : [Color(red: 0.051, green: 0.275, blue: 0.192), Color(red: 0.039, green: 0.173, blue: 0.125), Color(red: 0.027, green: 0.09, blue: 0.067)]
    }
    private let dark = Color(red: 0.043, green: 0.129, blue: 0.09)
    private let gold = Color(red: 1, green: 0.824, blue: 0.341), pale = Color(red: 1, green: 0.941, blue: 0.71)

    var body: some View {
        ZStack {
            LinearGradient(stops: [.init(color: back[0], location: 0), .init(color: back[1], location: 0.55), .init(color: back[2], location: 1)],
                           startPoint: .top, endPoint: .bottom)
            GeometryReader { space in
                ZStack {
                    Rosette().stroke(line, lineWidth: 0.7)
                        .frame(width: 530, height: 530)
                        .drawingGroup()
                        .rotationEffect(.degrees(turning ? 360 : 0))
                        .animation(still ? nil : .linear(duration: 140).repeatForever(autoreverses: false), value: turning)
                        .mask(RadialGradient(colors: [.white, .white, .clear], center: .center, startRadius: 0, endRadius: 265))
                        .scaleEffect(arrived || still ? 1 : 0.9)
                    Circle().fill(LinearGradient(colors: [pale, gold], startPoint: .top, endPoint: .bottom))
                        .frame(width: 92, height: 92)
                        .shadow(color: .black.opacity(light ? 0.18 : 0.35), radius: 18, y: 10)
                        .overlay(Outline.rupee.fill(dark).frame(width: 43, height: 52))
                        .scaleEffect(arrived || still ? 1 : 0.86)
                        .offset(y: -32)
                    Outline.name.fill(ink).frame(width: 150, height: 33)
                        .accessibilityElement().accessibilityLabel("Kaash")
                        .offset(y: 63)
                }
                .position(x: space.size.width / 2, y: space.size.height * 0.31)
            }
            VStack {
                Spacer()
                if lock.waiting {
                    Button {
                        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                        lock.open()
                    } label: {
                        Label("Unlock", systemImage: "faceid").font(.system(size: 18, weight: .bold)).foregroundColor(light ? .white : dark)
                            .frame(maxWidth: .infinity, minHeight: 56)
                            .background(light ? Color(red: 0.051, green: 0.353, blue: 0.251) : gold, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                    }
                    .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
            .padding(.horizontal, 24).padding(.bottom, 58)
            .animation(.spring(response: 0.4, dampingFraction: 0.85), value: lock.waiting)
        }
        .ignoresSafeArea()
        .onAppear {
            turning = true
            withAnimation(.spring(response: 0.6, dampingFraction: 0.7)) { arrived = true }
        }
    }
}

/// The same fine lines as on the Home page.
struct Rosette: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        for line in 0 ..< 16 {
            let k = Double(line)
            for step in 0 ... 180 {
                let t = Double(step) * .pi / 90
                let r = (0.74 + 0.16 * sin(9 * t + k * 0.4) + 0.07 * cos(4 * t - k * 0.3)) * Double(rect.width) / 2
                let point = CGPoint(x: Double(rect.midX) + r * cos(t), y: Double(rect.midY) + r * sin(t))
                if step == 0 { path.move(to: point) } else { path.addLine(to: point) }
            }
            path.closeSubpath()
        }
        return path
    }
}

/// Letters drawn from the app's own typeface, Anek Latin, stretched to fill the frame.
struct Outline: Shape {
    let path: Path

    init(_ text: String) {
        var path = Path(), words = text.split(separator: " ")[...]
        func point() -> CGPoint { CGPoint(x: Double(words.removeFirst()) ?? 0, y: Double(words.removeFirst()) ?? 0) }
        while let command = words.popFirst() {
            switch command {
            case "M": path.move(to: point())
            case "L": path.addLine(to: point())
            case "Q": let control = point(); path.addQuadCurve(to: point(), control: control)
            default: path.closeSubpath()
            }
        }
        self.path = path
    }

    func path(in rect: CGRect) -> Path {
        let box = path.boundingRect, scale = min(rect.width / box.width, rect.height / box.height)
        return path.applying(CGAffineTransform(translationX: -box.midX, y: -box.midY))
            .applying(CGAffineTransform(scaleX: scale, y: scale))
            .applying(CGAffineTransform(translationX: rect.midX, y: rect.midY))
    }

    static let rupee = Outline("M 994 -1278 L 57 -1278 L 74 -1057 L 1011 -1057 Z M 880 -13 L 728 -189 Q 684 -240 646 -283 Q 608 -326 564 -366 Q 521 -405 460 -444 L 458 -536 L 69 -637 L 69 -374 L 197 -355 L 459 0 L 880 0 Z M 420 -1086 Q 474 -1038 496 -988 Q 517 -937 517 -873 L 517 -810 Q 517 -725 466 -681 Q 415 -637 284 -637 L 69 -637 L 298 -380 L 391 -384 Q 634 -395 747 -496 Q 860 -596 860 -777 L 860 -821 Q 860 -902 838 -968 Q 816 -1033 766 -1086 Z M 994 -961 L 57 -961 L 74 -740 L 1011 -740 Z")
    static let name = Outline("M 987 0 L 525 -557 L 459 -557 L 459 -751 L 525 -751 L 986 -1278 L 1414 -1278 L 836 -628 L 836 -705 L 1428 0 Z M 129 0 L 129 -1278 L 490 -1278 L 490 0 Z M 2213 0 L 2224 -260 L 2220 -292 L 2220 -544 L 2217 -591 Q 2217 -666 2160 -703 Q 2102 -741 1971 -741 Q 1853 -741 1746 -714 Q 1640 -688 1542 -653 L 1575 -913 Q 1633 -938 1703 -958 Q 1774 -978 1857 -990 Q 1940 -1003 2034 -1003 Q 2192 -1003 2294 -968 Q 2397 -933 2456 -871 Q 2514 -810 2538 -728 Q 2562 -647 2562 -554 L 2562 0 Z M 1839 28 Q 1666 28 1576 -48 Q 1486 -123 1486 -259 L 1486 -276 Q 1486 -434 1596 -503 Q 1706 -572 1924 -592 L 2243 -622 L 2255 -431 L 1961 -400 Q 1888 -392 1858 -372 Q 1827 -351 1827 -311 L 1827 -306 Q 1827 -269 1858 -246 Q 1889 -224 1959 -224 Q 2031 -224 2083 -242 Q 2136 -260 2171 -290 Q 2205 -319 2224 -354 L 2280 -225 L 2212 -225 Q 2195 -154 2154 -96 Q 2112 -39 2036 -5 Q 1960 28 1839 28 Z M 3443 0 L 3454 -260 L 3450 -292 L 3450 -544 L 3447 -591 Q 3447 -666 3390 -703 Q 3332 -741 3201 -741 Q 3083 -741 2976 -714 Q 2870 -688 2772 -653 L 2805 -913 Q 2863 -938 2933 -958 Q 3004 -978 3087 -990 Q 3170 -1003 3264 -1003 Q 3422 -1003 3524 -968 Q 3627 -933 3686 -871 Q 3744 -810 3768 -728 Q 3792 -647 3792 -554 L 3792 0 Z M 3069 28 Q 2896 28 2806 -48 Q 2716 -123 2716 -259 L 2716 -276 Q 2716 -434 2826 -503 Q 2936 -572 3154 -592 L 3473 -622 L 3485 -431 L 3191 -400 Q 3118 -392 3088 -372 Q 3057 -351 3057 -311 L 3057 -306 Q 3057 -269 3088 -246 Q 3119 -224 3189 -224 Q 3261 -224 3313 -242 Q 3366 -260 3401 -290 Q 3435 -319 3454 -354 L 3510 -225 L 3442 -225 Q 3425 -154 3384 -96 Q 3342 -39 3266 -5 Q 3190 28 3069 28 Z M 4443 33 Q 4301 33 4185 10 Q 4069 -12 3985 -44 L 3951 -323 Q 4046 -287 4165 -258 Q 4285 -230 4418 -230 Q 4521 -230 4564 -245 Q 4607 -261 4607 -301 L 4607 -302 Q 4607 -331 4585 -345 Q 4564 -360 4512 -369 Q 4460 -378 4368 -389 Q 4207 -409 4115 -446 Q 4022 -483 3983 -544 Q 3944 -605 3944 -695 L 3944 -701 Q 3944 -858 4065 -932 Q 4186 -1007 4423 -1007 Q 4561 -1007 4673 -985 Q 4786 -963 4866 -931 L 4899 -673 Q 4806 -707 4693 -729 Q 4580 -751 4462 -751 Q 4388 -751 4350 -744 Q 4311 -737 4297 -723 Q 4283 -709 4283 -689 L 4283 -688 Q 4283 -665 4298 -651 Q 4313 -637 4361 -626 Q 4409 -616 4508 -603 Q 4665 -583 4764 -553 Q 4862 -522 4908 -464 Q 4954 -407 4954 -305 L 4954 -302 Q 4954 -127 4829 -47 Q 4703 33 4443 33 Z M 5868 0 L 5868 -513 Q 5868 -567 5853 -612 Q 5838 -656 5798 -683 Q 5759 -709 5685 -709 Q 5628 -709 5586 -691 Q 5543 -672 5515 -642 Q 5487 -612 5470 -575 L 5405 -735 L 5479 -735 Q 5496 -810 5539 -870 Q 5583 -930 5658 -965 Q 5734 -1000 5846 -1000 Q 5973 -1000 6056 -954 Q 6140 -907 6181 -815 Q 6222 -723 6222 -587 L 6222 0 Z M 5120 0 L 5120 -1317 L 5472 -1317 L 5472 -987 L 5466 -644 L 5474 -633 L 5474 0 Z")
}

/// This copy of the app opens only until its signing profile runs out. The Mac renews it before
/// then; if that has not happened, remind the user 2 days and 1 day ahead.
enum Expiry {
    static let date: Date? = {
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let raw = try? Data(contentsOf: url),
              let from = raw.range(of: Data([0x3C] + "?xml".utf8)),
              let to = raw.range(of: Data([0x3C] + "/plist>".utf8), in: from.lowerBound ..< raw.endIndex),
              let plist = try? PropertyListSerialization.propertyList(from: raw[from.lowerBound ..< to.upperBound], format: nil)
        else { return nil }
        return (plist as? [String: Any])?["ExpirationDate"] as? Date
    }()

    static var text: String { date?.formatted(.dateTime.day().month().hour().minute()) ?? "" }

    /// Reminders keep the same names, so the ones for a renewed copy replace the old ones.
    static func remind() {
        guard let date else { return }
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ["ends-1", "ends-2"])
        center.removeDeliveredNotifications(withIdentifiers: ["ends-1", "ends-2"])
        for days in [2, 1] {
            let when = daytime(date.addingTimeInterval(-86400 * Double(days)))
            guard when > Date() else { continue }
            let note = UNMutableNotificationContent()
            note.title = days == 2 ? "Kaash 2 ദിവസം കൂടി തുറക്കും" : "Kaash നാളെ തുറക്കാതാകും"
            note.body = "ഫോൺ unlock ചെയ്ത് Mac-ൽ cable വഴി കുത്തിവെക്കൂ, 2 മണിക്കൂറിനുള്ളിൽ ആപ്പ് തനിയെ പുതുങ്ങും. ആപ്പ് delete ചെയ്യരുത്."
            note.sound = .default
            let at = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: when)
            center.add(UNNotificationRequest(identifier: "ends-\(days)", content: note,
                                             trigger: UNCalendarNotificationTrigger(dateMatching: at, repeats: false)))
        }
    }

    /// Between 9 PM and 9 AM, remind at 8 PM the evening before instead.
    private static func daytime(_ when: Date) -> Date {
        let calendar = Calendar.current, hour = calendar.component(.hour, from: when)
        if (9..<21).contains(hour) { return when }
        let day = hour < 9 ? when.addingTimeInterval(-86400) : when
        return calendar.date(bySettingHour: 20, minute: 0, second: 0, of: day) ?? when
    }
}

/// The action that an automation in the Shortcuts app runs when a bank SMS arrives.
struct AddBankMessage: AppIntent {
    static var title: LocalizedStringResource = "Add bank SMS to Kaash"
    static var description = IntentDescription("Reads the amount in a bank message and adds it as an expense or income. Codes and offers are ignored.")
    static var openAppWhenRun = false

    @Parameter(title: "Message")
    var message: String

    static var parameterSummary: some ParameterSummary { Summary("Add \(\.$message) to Kaash") }

    func perform() async throws -> some IntentResult {
        try await Inbox.add(message)
        return .result()
    }
}

/// Payments read from bank messages wait here, one small file each, until the page takes them.
/// The message itself is never stored.
enum Inbox {
    static let changed = Notification.Name("KaashInbox")
    private static var folder: URL {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("inbox")
    }

    static func add(_ text: String) async throws {
        let found = Rules.call("kaashSms", [text, Store.saved()]) as? [String: Any]
        UserDefaults.standard.set(Date().timeIntervalSince1970 * 1000, forKey: "smsLast")
        UserDefaults.standard.set(found?["k"] as? String ?? "", forKey: "smsKind")
        guard var item = found, let key = item["key"] as? String, let amount = item["amt"] as? Double else { return }
        item["at"] = (Date().timeIntervalSince1970 * 1000).rounded()
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try JSONSerialization.data(withJSONObject: item).write(to: folder.appendingPathComponent(key + ".json"), options: .atomic)
        await MainActor.run { NotificationCenter.default.post(name: changed, object: nil) }

        let note = UNMutableNotificationContent(), who = item["n"] as? String ?? ""
        let rupees = amount.formatted(.number.precision(.fractionLength(amount == amount.rounded() ? 0 : 2)).locale(Locale(identifier: "en_IN")))
        note.title = "₹\(rupees) \(item["k"] as? String == "in" ? "income" : "expense") added"
        let label = item["label"] as? String ?? ""
        note.body = [who, label.isEmpty ? "Open Kaash to choose a category" : label].filter { !$0.isEmpty }.joined(separator: ". ") + "."
        note.userInfo = ["open": "home"]
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "sms-" + key, content: note, trigger: nil))
        await Plan.shared.run()
    }

    static func waiting() -> [[String: Any]] {
        let files = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
        return files.filter { $0.pathExtension == "json" }.compactMap { try? JSONSerialization.jsonObject(with: Data(contentsOf: $0)) as? [String: Any] }
            .sorted { ($0["at"] as? Double ?? 0) < ($1["at"] as? Double ?? 0) }
    }

    static func list() throws -> String {
        let open = UserDefaults.standard.string(forKey: "openPage") ?? ""
        UserDefaults.standard.removeObject(forKey: "openPage")
        let all: [String: Any] = ["items": waiting(), "open": open, "last": UserDefaults.standard.double(forKey: "smsLast"), "kind": UserDefaults.standard.string(forKey: "smsKind") ?? ""]
        return String(decoding: try JSONSerialization.data(withJSONObject: all), as: UTF8.self)
    }

    static func remove(_ keys: [String]) {
        for key in keys where !key.isEmpty && key.allSatisfy({ $0.isLetter || $0.isNumber }) {
            try? FileManager.default.removeItem(at: folder.appendingPathComponent(key + ".json"))
        }
    }
}

/// The page's own rules, run outside the page, so there is only one set of them.
enum Rules {
    private static let script: String? = {
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html"),
              let page = try? String(contentsOf: url, encoding: .utf8),
              let from = page.range(of: "/*RULES-START*/"), let to = page.range(of: "/*RULES-END*/") else { return nil }
        return String(page[from.upperBound ..< to.lowerBound])
    }()

    static func call(_ name: String, _ arguments: [Any]) -> Any? {
        guard let script, let context = JSContext() else { return nil }
        context.evaluateScript(script)
        guard let answer = context.objectForKeyedSubscript(name)?.call(withArguments: arguments), answer.isObject else { return nil }
        return answer.toObject()
    }
}

/// Plans the Sunday summary and bill reminders, and sends budget alerts. It runs after every
/// change, also when a bank SMS arrives with the app closed, so the figures are up to date.
actor Plan {
    static let shared = Plan()
    @MainActor private static var next: Task<Void, Never>?

    nonisolated static func soon() {
        Task { @MainActor in
            next?.cancel()
            next = Task {
                try? await Task.sleep(nanoseconds: 700_000_000)
                if !Task.isCancelled { await shared.run() }
            }
        }
    }

    func run() async {
        let now = Date()
        guard let plan = Rules.call("kaashPlan", [Store.saved(), Inbox.waiting(), now.timeIntervalSince1970 * 1000]) as? [String: Any] else { return }
        let center = UNUserNotificationCenter.current()
        guard await center.notificationSettings().authorizationStatus == .authorized else { return }

        var sent = (UserDefaults.standard.stringArray(forKey: "alertsSent") ?? [])
        var fresh: [[String: Any]] = []
        for alert in plan["alerts"] as? [[String: Any]] ?? [] {
            guard let id = alert["id"] as? String, !sent.contains(id) else { continue }
            sent += [id] + (alert["also"] as? [String] ?? [])
            fresh.append(alert)
        }
        UserDefaults.standard.set(Array(sent.suffix(200)), forKey: "alertsSent")
        for alert in fresh { try? await center.add(request(alert, trigger: nil)) }

        let later = plan["later"] as? [[String: Any]] ?? []
        let ids = Set(later.compactMap { $0["id"] as? String })
        let old = await center.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix("plan-") && !ids.contains($0) }
        center.removePendingNotificationRequests(withIdentifiers: old)
        for note in later {
            guard let at = note["at"] as? Double else { continue }
            let when = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: Date(timeIntervalSince1970: at / 1000))
            try? await center.add(request(note, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
        }
    }

    private func request(_ note: [String: Any], trigger: UNNotificationTrigger?) -> UNNotificationRequest {
        let content = UNMutableNotificationContent()
        content.title = note["title"] as? String ?? "Kaash"
        content.body = note["body"] as? String ?? ""
        content.sound = .default
        content.userInfo = ["open": note["open"] as? String ?? "home"]
        return UNNotificationRequest(identifier: note["id"] as? String ?? UUID().uuidString, content: content, trigger: trigger)
    }
}

/// A tapped notification opens the page it is about.
final class Taps: NSObject, UNUserNotificationCenterDelegate {
    static let shared = Taps()

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler done: @escaping () -> Void) {
        if let page = response.notification.request.content.userInfo["open"] as? String {
            UserDefaults.standard.set(page, forKey: "openPage")
            NotificationCenter.default.post(name: Inbox.changed, object: nil)
        }
        done()
    }

    /// With the app open, a payment from an SMS already shows on the page itself.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler show: @escaping (UNNotificationPresentationOptions) -> Void) {
        show(notification.request.identifier.hasPrefix("sms-") ? [] : [.banner, .list, .sound])
    }
}

/// Keeps everything in one JSON file on the phone. Each save replaces the file in one step,
/// so a crash or a flat battery leaves the last good copy in place.
final class Store {
    private let folder: URL
    private var file: URL { folder.appendingPathComponent("kaash.json") }
    /// What a new install starts with. Money saved before the challenge is entered in Settings.
    private let firstRun = #"{"main":{"start":0}}"#

    init() {
        folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
    }

    /// What is saved now, only for reading.
    static func saved() -> [String: Any] {
        guard let data = try? Data(contentsOf: Store().file) else { return [:] }
        return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
    }

    func load() throws -> String {
        guard FileManager.default.fileExists(atPath: file.path) else { return firstRun }
        let data = try Data(contentsOf: file)
        if (try? JSONSerialization.jsonObject(with: data)) is [String: Any], let text = String(data: data, encoding: .utf8) {
            return text
        }
        // Never overwrite a file that can't be read: set it aside first.
        let aside = folder.appendingPathComponent("kaash-unreadable-\(Int(Date().timeIntervalSince1970)).json")
        try FileManager.default.moveItem(at: file, to: aside)
        return firstRun
    }

    func save(_ json: String) throws {
        let data = Data(json.utf8)
        guard (try JSONSerialization.jsonObject(with: data)) is [String: Any] else { throw CocoaError(.fileWriteUnknown) }
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try data.write(to: file, options: .atomic)
    }
}

/// SwiftUI hides the notch and home bar sizes from a full screen web view, so read them from
/// the window and give them to the page.
final class PageView: WKWebView {
    override func layoutSubviews() { super.layoutSubviews(); sendInsets(); stopBounce() }
    override func didMoveToWindow() { super.didMoveToWindow(); sendInsets() }

    /// The page scrolls inside its own scroll view: stop that one from springing past its ends too.
    func stopBounce() { scrollers(in: self).forEach { $0.bounces = false } }

    func scrollers(in view: UIView) -> [UIScrollView] {
        view.subviews.flatMap { ($0 is UIScrollView ? [$0 as! UIScrollView] : []) + scrollers(in: $0) }
    }

    func sendInsets() {
        guard let safe = window?.safeAreaInsets else { return }
        evaluateJavaScript("""
        document.documentElement.style.setProperty('--safe-top', '\(safe.top)px');
        document.documentElement.style.setProperty('--safe-bottom', '\(safe.bottom)px');
        """)
    }
}

struct KaashView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        let bridge = context.coordinator
        config.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "store")
        config.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "share")
        config.userContentController.add(bridge, name: "haptic")

        let web = PageView(frame: .zero, configuration: config)
        web.navigationDelegate = bridge
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Launch")
        web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.scrollView.showsVerticalScrollIndicator = false
        web.scrollView.showsHorizontalScrollIndicator = false
        web.allowsLinkPreview = false
        bridge.web = web
        bridge.watchInbox()
        bridge.open()
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
        weak var web: PageView?
        private let store = Store()
        private let select = UISelectionFeedbackGenerator()
        private let medium = UIImpactFeedbackGenerator(style: .medium)
        private let heavy = UIImpactFeedbackGenerator(style: .heavy)
        private let notice = UINotificationFeedbackGenerator()

        private var inbox: NSObjectProtocol?

        func watchInbox() {
            inbox = NotificationCenter.default.addObserver(forName: Inbox.changed, object: nil, queue: .main) { [weak self] _ in
                Task { @MainActor in self?.web?.evaluateJavaScript("void window.kaashTake?.()") }
            }
        }

        func open() {
            guard let page = Bundle.main.url(forResource: "index", withExtension: "html") else { return }
            web?.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
            medium.prepare()
        }

        // iOS may stop the page's process in the background: load it again.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { open() }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let kind = message.body as? String else { return }
            if checking { print("KAASH haptic received: \(kind)") }
            switch kind {
            case "bar-green": TopBar.overGreen = true
            case "bar-page": TopBar.overGreen = false
            case "select": select.selectionChanged(); select.prepare()
            case "medium": medium.impactOccurred(intensity: 1); medium.prepare()
            case "heavy": heavy.impactOccurred(intensity: 1); heavy.prepare()
            case "success":
                heavy.impactOccurred(intensity: 1)
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.09) { [notice] in notice.notificationOccurred(.success) }
            case "cheer":
                notice.notificationOccurred(.success)
                for step in 1...6 {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.2 + Double(step) * 0.11) { [heavy] in heavy.impactOccurred(intensity: 1) }
                }
            default: break
            }
        }

        /// Launched with -check, the app says over the cable whether the page, the saved data and
        /// the haptics are connected. It only reads: nothing saved is changed.
        private let checking = ProcessInfo.processInfo.arguments.contains("-check")

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            web?.sendInsets()
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak web] in web?.stopBounce() }
            if Expiry.date != nil {
                webView.callAsyncJavaScript("document.querySelector('#s-exp .note').append(' This copy of the app opens until ' + until + '. Your Mac renews it before then.')",
                                            arguments: ["until": Expiry.text], in: nil, in: .page)
            }
            guard checking else { return }
            print("KAASH opens until: \(Expiry.text)")
            DispatchQueue.main.asyncAfter(deadline: .now() + 6) {
                let center = UNUserNotificationCenter.current()
                center.getNotificationSettings { print("KAASH notifications allowed: \($0.authorizationStatus == .authorized)") }
                center.getPendingNotificationRequests { all in
                    for one in all { print("KAASH reminder \(one.identifier): \((one.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate()?.description ?? "none")") }
                }
            }
            let sample = Rules.call("kaashSms", ["Sent Rs.250.00 From HDFC Bank A/C *1234 To SWIGGY On 23/12/26 Ref 635712345678", [String: Any]()]) as? [String: Any]
            print("KAASH sms reader: \(sample?["k"] ?? "none") \(sample?["amt"] ?? 0) \(sample?["n"] ?? "") \(sample?["label"] ?? "")")
            print("KAASH hardware haptics: \(CHHapticEngine.capabilitiesForHardware().supportsHaptics)")
            let look = """
            const b = document.querySelector('nav [data-go=savings]');
            for (let i = 0; i < 8; i++) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await new Promise(r => setTimeout(r, 400)) }
            b.click(); await new Promise(r => setTimeout(r, 1500));
            return ['haptics setting ' + document.getElementById('s-hap').checked, 'savings shown ' + /[1-9]/.test(document.getElementById('c-saved').textContent),
              'overscroll ' + getComputedStyle(document.getElementById('view')).overscrollBehaviorY, 'warning "' + document.getElementById('warn').textContent + '"', 'top inset ' + getComputedStyle(document.getElementById('app')).paddingTop,
              'nav bottom gap ' + (innerHeight - document.querySelector('nav').getBoundingClientRect().bottom)].join(', ')
            """
            webView.callAsyncJavaScript(look, arguments: [:], in: nil, in: .page) { result in
                print("KAASH page: \(result)")
                let locked = TopBar.locked
                let all = self.web.map { $0.scrollers(in: $0) } ?? []
                // The page now shows Savings. Look at the bar as it is without the lock screen.
                TopBar.locked = false
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in
                    print("KAASH top bar: over green \(TopBar.overGreen), white \(self?.web?.window?.windowScene?.statusBarManager?.statusBarStyle == .lightContent)")
                    TopBar.locked = locked
                }
                print("KAASH scrollers: \(all.count), that can bounce: \(all.filter(\.bounces).count)")
            }
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                                   replyHandler: @escaping (Any?, String?) -> Void) {
            guard let body = message.body as? [String: Any] else { return replyHandler(nil, "bad message") }
            do {
                if message.name == "share" {
                    try share(name: body["filename"] as? String ?? "kaash.csv", text: body["data"] as? String ?? "")
                    replyHandler(true, nil)
                } else if body["op"] as? String == "load" {
                    replyHandler(try store.load(), nil)
                } else if body["op"] as? String == "inbox" {
                    replyHandler(try Inbox.list(), nil)
                } else if body["op"] as? String == "inboxDone" {
                    Inbox.remove(body["keys"] as? [String] ?? [])
                    replyHandler(true, nil)
                } else if let json = body["json"] as? String {
                    try store.save(json)
                    Plan.soon()
                    replyHandler(true, nil)
                } else {
                    replyHandler(nil, "bad message")
                }
            } catch {
                replyHandler(nil, error.localizedDescription)
            }
        }

        private func share(name: String, text: String) throws {
            let url = FileManager.default.temporaryDirectory.appendingPathComponent((name as NSString).lastPathComponent)
            try Data(text.utf8).write(to: url, options: .atomic)
            let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            web?.window?.rootViewController?.present(sheet, animated: true)
        }
    }
}
