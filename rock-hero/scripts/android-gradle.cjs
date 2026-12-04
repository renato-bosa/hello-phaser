const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const task = process.argv[2];
if (!['assembleDebug', 'bundleRelease'].includes(task)) throw new Error('Tarefa Gradle inválida.');
const root = path.resolve(__dirname, '..');
const env = { ...process.env };
if (process.platform === 'win32' && !env.JAVA_HOME) {
    const bundledJdk = path.join(env.ProgramFiles || 'C:/Program Files', 'Android/Android Studio/jbr');
    if (fs.existsSync(path.join(bundledJdk, 'bin/java.exe'))) env.JAVA_HOME = bundledJdk;
}
if (!env.ANDROID_HOME && !fs.existsSync(path.join(root, 'android/local.properties'))) {
    console.error('Configure o SDK abrindo android/ no Android Studio, ou defina ANDROID_HOME. Veja docs/ANDROID.md.');
    process.exit(1);
}
const windows = process.platform === 'win32';
const result = spawnSync(windows ? (env.ComSpec || 'cmd.exe') : 'sh',
    windows ? ['/d', '/c', `gradlew.bat ${task}`] : ['gradlew', task],
    { cwd: path.join(root, 'android'), env, stdio: 'inherit' });
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
