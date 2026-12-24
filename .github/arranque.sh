adb install bingus.apk
P=io.github.pabloaixa.bingus
adb shell cmd uimode night yes
sleep 5
adb shell input keyevent HOME
abrir() { adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n $P/.MainActivity; }
abrir; sleep 12; adb shell am force-stop $P; sleep 3
adb shell "screenrecord --time-limit 9 --bit-rate 8000000 /sdcard/v.mp4" &
sleep 1.5; abrir; wait
adb pull /sdcard/v.mp4 v.mp4
ffmpeg -v error -y -i v.mp4 -vf "fps=10,trim=start=1:end=7,scale=150:-1,tile=15x4" -frames:v 1 -q:v 6 tira.jpg
adb logcat -d | grep -iE "AndroidRuntime|splash" | tail -20
adb shell am force-stop $P; adb shell input keyevent HOME; sleep 2
adb shell input swipe 540 1900 540 500 300; sleep 3
adb exec-out screencap -p > i.png
ffmpeg -v error -y -i i.png -vf scale=540:-1 -q:v 5 icono.jpg
