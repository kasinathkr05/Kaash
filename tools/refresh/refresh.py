"""Keeps the Kaash app on the iPhone from expiring: signs it again and installs it over
the old one. launchd starts this every 2 hours; most runs end at once with nothing to do."""
import datetime, glob, hashlib, json, os, plistlib, shutil, subprocess, sys, time

HOME = os.path.expanduser('~')
ROOT = os.path.join(HOME, 'Library/Application Support/KaashRefresh')
BUNDLE = os.environ.get('KAASH_BUNDLE_ID', 'com.example.kaash')
DATA = 'Library/Application Support/kaash.json'
RENEW_BELOW, WARN_BELOW = 5.0, 3.0  # days left
STATE, FORCE = os.path.join(ROOT, 'state.json'), os.path.join(ROOT, 'force')
PROFILES = [os.path.join(HOME, 'Library/Developer/Xcode/UserData/Provisioning Profiles'),
            os.path.join(HOME, 'Library/MobileDevice/Provisioning Profiles')]


def log(*words):
    print(time.strftime('%Y-%m-%d %H:%M:%S'), *words, flush=True)


def run(args, limit):
    try:
        r = subprocess.run(args, capture_output=True, text=True, timeout=limit)
        return r.returncode, r.stdout + r.stderr
    except subprocess.TimeoutExpired:
        return 124, 'no answer in %d seconds' % limit


def must(what, args, limit):
    code, out = run(args, limit)
    if code:
        raise RuntimeError('%s failed (%d): %s' % (what, code, out[-1500:]))
    return out


def profile(path):
    r = subprocess.run(['/usr/bin/security', 'cms', '-D', '-i', path], capture_output=True, timeout=30)
    return plistlib.loads(r.stdout) if r.returncode == 0 else {}


def app_id(p):
    return p.get('Entitlements', {}).get('application-identifier', '')


def days_left(when):
    now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    return (when - now).total_seconds() / 86400


def save(state):
    with open(STATE + '.new', 'w') as f:
        json.dump(state, f, indent=1)
    os.replace(STATE + '.new', STATE)


def transport(phone):
    out = os.path.join(ROOT, 'devices.json')
    run(['/usr/bin/xcrun', 'devicectl', 'list', 'devices', '--json-output', out], 60)
    try:
        with open(out) as f:
            for d in json.load(f)['result']['devices']:
                if phone in (d.get('identifier'), d.get('hardwareProperties', {}).get('udid')):
                    return d.get('connectionProperties', {}).get('transportType', 'unknown')
    except (OSError, ValueError, KeyError):
        pass
    return 'unknown'


def copy_data(phone, name):
    """Reads the app's data file off the phone. It changes nothing there."""
    to = os.path.join(ROOT, 'data', name)
    must('reaching the phone', ['/usr/bin/xcrun', 'devicectl', 'device', 'copy', 'from', '--device', phone,
         '--domain-type', 'appDataContainer', '--domain-identifier', BUNDLE,
         '--source', DATA, '--destination', to], 120)
    with open(to, 'rb') as f:
        raw = f.read()
    if not isinstance(json.loads(raw).get('main'), dict):
        raise RuntimeError('the copied data does not look like Kaash data')
    return raw


def sign(state):
    """Xcode reuses a profile until it runs out, so set ours aside to get a new one."""
    aside = os.path.join(ROOT, 'old-profiles')
    os.makedirs(aside, exist_ok=True)
    moved = []
    try:
        for folder in PROFILES:
            for path in glob.glob(os.path.join(folder, '*.mobileprovision')):
                if app_id(profile(path)) == state['app_id']:
                    to = os.path.join(aside, os.path.basename(path))
                    shutil.move(path, to)
                    moved.append((to, path))
        must('building', ['/usr/bin/xcrun', 'xcodebuild', '-project', os.path.join(ROOT, 'project/Kaash.xcodeproj'),
             '-scheme', 'Kaash', '-configuration', 'Debug', '-destination', 'generic/platform=iOS',
             '-derivedDataPath', os.path.join(ROOT, 'build'), '-allowProvisioningUpdates',
             'DEVELOPMENT_TEAM=' + state['team'], 'build'], 900)
        app = os.path.join(ROOT, 'build/Build/Products/Debug-iphoneos/Kaash.app')
        p = profile(os.path.join(app, 'embedded.mobileprovision'))
        if app_id(p) != state['app_id']:
            raise RuntimeError('the new build is signed for a different app or team, so it was not installed')
        return app, p['ExpirationDate']
    except Exception:
        for to, path in moved:
            if not os.path.exists(path):
                shutil.move(to, path)
        raise


def refresh(state, forced=False):
    phone = state['phone']
    name = time.strftime('kaash-%Y%m%d-%H%M%S')
    os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
    copy_data(phone, name + '.json')
    how = transport(phone)
    log('phone reached over', how)
    app, ends = sign(state)
    # a new version may go in at any time; only a renewal has to bring a later date
    if days_left(ends) - days_left(datetime.datetime.fromisoformat(state['ends'])) < (-0.01 if forced else 0.01):
        raise RuntimeError('Apple gave no later date: still ' + ends.isoformat())
    # copy again right before installing, so the copy holds anything added during the build
    before = copy_data(phone, name + '.json')
    must('installing', ['/usr/bin/xcrun', 'devicectl', 'device', 'install', 'app', '--device', phone, app], 300)
    state.update(ends=ends.isoformat(), refreshed=time.strftime('%Y-%m-%d %H:%M:%S'), over=how, error='')
    save(state)
    log('installed, now valid until', ends.isoformat(), 'UTC')
    after = copy_data(phone, 'after.json')
    log('data on the phone is', 'the same as before' if after == before else 'DIFFERENT from before',
        hashlib.sha256(after).hexdigest()[:12])
    for old in sorted(glob.glob(os.path.join(ROOT, 'data', 'kaash-*.json')))[:-15]:
        os.remove(old)


def tell_app(state):
    """Starts the app in the background, so it moves its reminders to the new date."""
    code, out = run(['/usr/bin/xcrun', 'devicectl', 'device', 'process', 'launch', '--no-activate',
                     '--device', state['phone'], BUNDLE], 90)
    if code:
        log('could not start the app yet, will try again:', out[-300:].strip())
        return
    state['told'] = state['ends']
    save(state)
    log('the app has moved its reminders')


def warn(state, left):
    if left >= WARN_BELOW or time.time() - state.get('warned', 0) < 20 * 3600:
        return
    state['warned'] = time.time()
    save(state)
    text = ('Kaash ആപ്പ് പുതുക്കാൻ പറ്റുന്നില്ല. ' +
            ('ഇനി %d ദിവസം കൂടി തുറക്കും. ' % int(left) if left >= 1 else 'അത് ഉടൻ തുറക്കാതാകും. ') +
            'iPhone unlock ചെയ്ത് cable വഴി ഈ Mac-ൽ കുത്തിവെക്കൂ. ആപ്പ് delete ചെയ്യരുത്.')
    run(['/usr/bin/osascript', '-e', 'on run a', '-e',
         'display alert "Kaash" message (item 1 of a) as warning giving up after 1800', '-e', 'end run', text], 1900)


def main():
    with open(STATE) as f:
        state = json.load(f)
    left = days_left(datetime.datetime.fromisoformat(state['ends']))
    forced = os.path.exists(FORCE)
    if left >= RENEW_BELOW and not forced:
        if state.get('told') != state['ends']:
            tell_app(state)
        return 0
    if forced:
        os.remove(FORCE)
    log('%.1f days left, refreshing' % left)
    try:
        refresh(state, forced)
        tell_app(state)
        return 0
    except Exception as e:
        log('FAILED:', e)
        state['error'] = str(e)[:500]
        save(state)
        warn(state, days_left(datetime.datetime.fromisoformat(state['ends'])))
        return 1


if __name__ == '__main__':
    sys.exit(main())
