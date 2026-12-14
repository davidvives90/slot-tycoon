# Slot Racing

Juego de gestión y carreras de Scalextric (antes «Slot Tycoon») para Android: campeonatos, 195 coches, 91 circuitos (50 reales), modo Digital, equipo, temporadas y mucho más.

## Cómo está hecho

App nativa en **Kotlin + Jetpack Compose** (`app/`) que ejecuta el motor de carreras en un WebView. El paso a nativo va por fases: ya son nativos el arranque, la vibración, la copia de la partida, la copia de seguridad, las fotos, el botón atrás, el **concesionario**, el **garaje**, el **taller**, los **campeonatos**, el **campeonato en curso** y los **resultados**; el resto de menús irán pasando a Compose poco a poco. El motor sigue siendo la fuente de verdad de la partida: las pantallas nativas le piden datos y acciones (`engine/GameEngine.kt` ↔ `web/src/native.js`).

```
app/                  App Android (Kotlin, Compose, Material 3)
  └─ src/main/java/com/slottycoon/game/
       MainActivity.kt        WebView, arranque, atrás, pantalla completa
       bridge/                Puente JavaScript ↔ Kotlin (SlotNative) y vibración
       data/                  Copia espejo de la partida y guardado de fotos
       backup/                Pantalla nativa de copia de seguridad (Compose + ViewModel)
web/src/              Motor del juego (JavaScript): física, gráficos, menús
web/build.py          Une el motor en app/src/main/assets/index.html (GitHub lo ejecuta en cada compilación; en local: `python3 web/build.py`)
tools/                Generadores: circuitos reales, economía, coches
```

## Compilar

**En GitHub:** cada `push` a `main` compila y deja «Slot Racing X.Y.Z.apk» y el AAB en *Actions* → la ejecución → *Artifacts*.

**Versiones:** el número está en el archivo `VERSION` y lo que cambia en cada una, en [`CHANGELOG.md`](CHANGELOG.md). Al subir el número (con su apartado en el CHANGELOG), GitHub publica sola la *Release* `vX.Y.Z` con la APK, el AAB y esas notas.

**En local:** Android Studio (con Python 3 instalado) o `./gradlew assembleRelease`.

### Firma

Para que la APK se instale encima de versiones anteriores y se pueda subir a Google Play hay que firmarla siempre con la misma clave. En el repositorio, *Settings → Secrets and variables → Actions*, crea:

| Secreto | Valor |
|---|---|
| `KEYSTORE_BASE64` | el archivo `.jks` en base64 |
| `KEYSTORE_PASSWORD` | contraseña del almacén |
| `KEY_ALIAS` | alias de la clave |
| `KEY_PASSWORD` | contraseña de la clave |

Sin esos secretos la compilación funciona igual, pero firma con una clave de depuración.

## Créditos

Tipografías Saira Condensed y Barlow (SIL Open Font License, ver `licenses/`).


Trazados de los circuitos de F1: datos GeoJSON de [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (licencia MIT, © Tomislav Bacinger), adaptados a escala Scalextric.
