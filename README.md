# Bingus

Aplicación para crear bingos de frases y jugarlos en grupo. El administrador escribe 16 frases o más (hasta 60), todos ven el mismo cartón y cualquiera marca las casillas con su color. En el modo individual, cada persona escribe un cartón, se reparten al azar y gana quien completa antes el que le ha tocado. Está en español, inglés, catalán, francés, italiano y portugués.

## Usarla

- **Android:** descarga [bingus.apk](https://github.com/pabloaixa/bingus/releases/latest/download/bingus.apk) y ábrelo. El móvil pedirá permiso para instalar apps de fuera de la tienda. Cuando hay una versión nueva, la app avisa al abrirse y se actualiza desde ahí mismo.
- **iPhone:** abre <https://pabloaixa.github.io/bingus/> en Safari, toca Compartir y luego «Añadir a pantalla de inicio».

## Puesta en marcha (una sola vez)

1. **Supabase.** Crea un proyecto en <https://supabase.com/dashboard>. En *SQL Editor*, pega y ejecuta (*Run*), en orden, el contenido de cada archivo de [`supabase/migrations`](supabase/migrations).
2. **Cuentas sin correo de confirmación.** En *Authentication → Sign In / Providers → Email*, desactiva *Confirm email*. El correo que trae Supabase solo escribe a los miembros del propio proyecto, así que tus amigos nunca recibirían la confirmación.
3. **Conexión.** Copia `.env.example` como `.env` y pon la *Project URL* y la *Publishable key*. Las dos son públicas. La clave secreta y la contraseña de la base de datos no se suben nunca.
4. **Web.** En GitHub, *Settings → Pages → Source*: elige *GitHub Actions*.
5. **Firma de Android.** En *Settings → Secrets and variables → Actions*, crea `FIRMA_ANDROID` (el archivo de firma en base64) y `CLAVE_FIRMA_ANDROID` (su contraseña). Guarda una copia de ambos: sin ellos no se pueden publicar actualizaciones.

Desde entonces, cada cambio que llega a `main` publica la web y un APK nuevo.

## Desarrollo

```sh
npm ci
npm start                     # abre la app con Expo
npm run tipos && npm test     # comprueba el código
./supabase/tests/probar.sh    # comprueba la base de datos (necesita PostgreSQL)
```

El código de las pantallas está en `src/app` y sus textos, en `src/lib/idiomas`: `es.ts` manda y los demás idiomas deben tener las mismas claves. Las reglas del juego y los permisos están en la base de datos (`supabase/migrations`): la app no puede saltárselos.

La política de privacidad y las normas de uso están en `src/lib/legal`. Quién responde de los datos y su correo, en `responsable.ts`. Al cambiar las dependencias hay que repetir la lista de licencias con `scripts/licencias.mjs`, que explica cómo.
