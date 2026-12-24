adb install bingus.apk
P=io.github.pabloaixa.bingus
adb shell cmd uimode night yes
adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n $P/.MainActivity
sleep 12; adb shell am force-stop $P; adb shell input keyevent HOME; sleep 4
# Se abre tocando el icono: desde la consola, Android 12 no enseña las bolas.
adb shell input swipe 540 1900 540 500 300; sleep 4
sitio() { adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml | grep -oE 'text="Bingus"[^>]*bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | tail -1 | grep -oE '[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+' | tr -c '0-9\n' ' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
S=$(sitio); echo "Icono en: $S"
adb shell screenrecord --time-limit 25 --bit-rate 8000000 /sdcard/v.mp4 &
sleep 6; adb shell input tap $S; sleep 14; adb shell input keyevent HOME
wait; sleep 2
adb pull /sdcard/v.mp4 v.mp4
ffprobe -v error -show_entries format=duration -of csv v.mp4
ffmpeg -v error -y -i v.mp4 -vf "fps=15,trim=start=5,crop=iw:iw*0.7,scale=150:-1,tile=15x14" -frames:v 1 -q:v 7 tira.jpg
