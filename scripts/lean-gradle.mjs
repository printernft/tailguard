// After `expo prebuild`, keep Gradle's memory use down on a busy machine and, for debug,
// build only the ABI you need:  node scripts/lean-gradle.mjs x86_64      (emulator)
//                               node scripts/lean-gradle.mjs arm64-v8a   (Seeker and most phones)
import { readFileSync, writeFileSync } from 'node:fs'

const abis = process.argv[2] || 'x86_64,arm64-v8a'
const file = new URL('../android/gradle.properties', import.meta.url)
let text = readFileSync(file, 'utf8')
const set = (key, value) => {
  const re = new RegExp(`^${key.replace(/\./g, '\\.')}=.*$`, 'm')
  text = re.test(text) ? text.replace(re, `${key}=${value}`) : `${text.trimEnd()}\n${key}=${value}\n`
}
set('org.gradle.jvmargs', '-Xmx1536m -XX:MaxMetaspaceSize=512m')
set('org.gradle.parallel', 'false')
set('org.gradle.workers.max', '2')
set('reactNativeArchitectures', abis)
// R8 minify strips WorkManager's Room database (expo-background-task) and the app crashes on launch.
set('android.enableMinifyInReleaseBuilds', 'false')
writeFileSync(file, text)
console.log(`gradle.properties: lean, ABIs ${abis}`)
