# Books' Castle

*by Jesús Fazza*

[Español](#español) · [English](#english)

---

## Español

Books' Castle es una app de Windows para escribir con todo cifrado y para tener otra forma de leer. Funciona sin internet: no hace ninguna conexión, y tus textos solo salen de la app si tú decides exportarlos.

### Qué hace

- **Escritos:** novelas, cuentos, ensayos y poemas, con capítulos, personajes, plantillas, notas, versiones, meta diaria y racha.
- **Libros:** traes libros PDF, EPUB o TXT de tus carpetas y los lees con marcador, notas y tiempo de lectura.
- **Borrar y Papelera:** un escrito se borra desde **Versiones › Borrar este escrito**, con doble confirmación; un libro se quita desde **Notas › Quitar este libro del estante**. Los dos van a la **Papelera**, cifrados, donde puedes **Restaurar** o **Borrar para siempre** durante 30 días. Después se borran solos.
- **Buscar y reemplazar** dentro de un escrito con Ctrl+F y Ctrl+H: cuenta las coincidencias, distingue mayúsculas si quieres, y reemplaza una o todas. Ctrl+Z lo deshace.
- **Corrector ortográfico sin internet** en español, inglés o los dos, con sugerencias al hacer clic derecho. Usa [nspell](https://github.com/wooorm/nspell) con los diccionarios Hunspell de LibreOffice (español) y SCOWL (inglés) que vienen dentro de la app. El corrector de Chromium no se usa porque descarga sus diccionarios de internet. Las palabras que agregas se guardan cifradas. No revisa palabras con mayúscula, para no marcar nombres propios.
- **Cambiar la contraseña** desde la biblioteca, escribiendo la actual. El código de recuperación sigue sirviendo.
- **Cifrado de verdad:** todo lo de Escritos y los libros que traes se guarda cifrado en tu computador.
- **Copia de seguridad cifrada** en un archivo `.bcastle`, con su propia contraseña.
- **Exportar** un escrito a TXT, PDF o Word (.docx), solo cuando tú lo pides. En Word cada capítulo queda como título.
- **Recordatorio semanal** para guardar una copia `.bcastle`. Se pospone una semana o se apaga.
- Noche, vela, sonidos de ambiente, estela del cursor, animaciones, español e inglés, tres niveles de rendimiento y seis íconos de escritorio en 8 bits.
- **Cómo funciona:** una guía con buscador abajo a la izquierda en todas las pantallas (también con F1 o ?).

### Contraseña y código de recuperación

Hay un solo usuario por computador, con una contraseña y sin nombre de usuario. La primera vez creas la contraseña y la app te muestra un código de recuperación una sola vez. Si recuerdas tu contraseña, la cambias en la biblioteca con **Cambiar la contraseña**, y el código sigue siendo el mismo. Si la olvidas, la cambias con el código, y entonces recibes un código nuevo. **Si pierdes la contraseña y el código, tus textos no se pueden recuperar**, porque están cifrados.

Las puertas se cierran solas tras unos minutos sin actividad (lo eliges en la app).

### Cómo se cifra

- Al crear la contraseña se genera una clave maestra al azar de 256 bits.
- Esa clave se guarda envuelta dos veces con **AES-256-GCM**: una con una clave sacada de tu contraseña y otra con una clave sacada del código de recuperación, las dos con **scrypt** (N = 2^17, r = 8, p = 1, sal al azar de 16 bytes).
- Cada escrito, versión, nota y libro va en su propio archivo cifrado con **AES-256-GCM** (IV al azar de 12 bytes). Los nombres de archivo son un HMAC-SHA256, así que no dejan ver títulos.
- Todo usa el módulo `crypto` de Node (OpenSSL/BoringSSL). No hay cifrado hecho a mano.
- Las copias `.bcastle` usan AES-256-GCM con PBKDF2-SHA256 (600 000 vueltas) de WebCrypto.
- Sin cifrar quedan solo las preferencias: idioma, sonido, ícono, rendimiento, tiempo del candado, idioma del corrector y las fechas del recordatorio de copia, para poder mostrar las puertas en tu idioma. La papelera va cifrada como todo lo demás.

Los datos viven en `%APPDATA%\Books' Castle\vault`. Si desinstalas la app, esa carpeta se queda.

**Límite importante:** el cifrado protege tus archivos, no tu pantalla. Cualquier persona o IA que pueda ver tu pantalla verá lo que escribes.

### Sin internet

- Las fuentes, PDF.js, jsPDF, nspell y los diccionarios van dentro de la app. Word (.docx) se arma dentro de la app, sin librerías externas.
- La ventana solo carga archivos de la propia app; cualquier pedido a internet se cancela, y la política de seguridad de contenido (CSP) tampoco deja conectar.
- No hay herramientas de desarrollador en la versión instalada, ni ventanas nuevas, ni navegación a otros sitios. La ventana no tiene acceso a Node.

### Instalar

Ejecuta `BooksCastle-Setup-1.0.0.exe`. Puedes elegir la carpeta. El instalador no está firmado, así que Windows SmartScreen puede avisar la primera vez: toca **Más información** y luego **Ejecutar de todas formas**.

### Armar desde el código

Necesitas Node.js 20 o más nuevo.

```
npm install
npm run vendor      # copia fuentes, PDF.js, jsPDF, nspell, diccionarios e íconos dentro de app/
npm run port        # convierte prototipo/index.html en app/renderer/index.html
npm test            # pruebas de la bóveda cifrada
sh test/e2e.sh      # pruebas de punta a punta (Linux, con xvfb)
npm start           # abre la app
npm run dist        # arma dist/BooksCastle-Setup-<versión>.exe
```

`npm run dist` funciona en Windows y en Linux sin Wine: electron-builder arma la app, `resedit` pone el ícono y NSIS arma el instalador (`build/installer.nsi`).

### Estructura

- `app/main.js`: proceso principal, bloqueo de red, ventana y diálogo de Guardar.
- `app/vault.js`: la bóveda cifrada.
- `app/preload.js` y `app/renderer/bridge.js`: el puente entre la ventana y la bóveda.
- `app/renderer/index.html`: la interfaz (sale del prototipo con `tools/port.js`, `tools/app-patch.js` y `tools/app-extra.js`).
- `app/renderer/spell-worker.js`: el corrector, aparte de la ventana para no trabarla.
- `build/`: instalador, ícono, bienvenida y licencia.
- `test/`: pruebas.

### Licencia

MIT. Copyright (c) 2026 Jesús Fazza. Hecha por Jesús Fazza con Claude Duet. Ver `LICENSE`. Los componentes de terceros (PDF.js, jsPDF, Electron, nspell, los diccionarios y las fuentes) mantienen sus propias licencias, incluidas en `app/renderer/vendor/`.

---

## English

Books' Castle is a Windows app for writing with everything encrypted, and a different way to read. It works offline: it makes no connections, and your writing only leaves the app if you choose to export it.

### What it does

- **Writings:** novels, short stories, essays and poems, with chapters, characters, templates, notes, versions, a daily goal and a streak.
- **Books:** bring PDF, EPUB or TXT books from your folders and read them with a bookmark, notes and reading time.
- **Deleting and Trash:** a writing is deleted from **Versions › Delete this writing**, with a two-step confirmation; a book is removed from **Notes › Remove this book from the shelf**. Both go to the **Trash**, encrypted, where you can **Restore** or **Delete forever** for 30 days. After that they are deleted on their own.
- **Find and replace** inside a writing with Ctrl+F and Ctrl+H: counts matches, can match case, and replaces one or all. Ctrl+Z undoes it.
- **Offline spellcheck** in Spanish, English or both, with suggestions on right-click. It uses [nspell](https://github.com/wooorm/nspell) with the LibreOffice Hunspell dictionary (Spanish) and SCOWL (English), bundled in the app. Chromium's spellchecker isn't used because it downloads its dictionaries from the internet. Words you add are stored encrypted. It skips capitalized words, so proper names aren't flagged.
- **Change the password** from the library by typing the current one. The recovery code keeps working.
- **Real encryption:** everything in Writings and the books you bring in is stored encrypted on your computer.
- **Encrypted backup** in a `.bcastle` file, with its own password.
- **Export** a writing to TXT, PDF or Word (.docx), only when you ask. In Word each chapter becomes a heading.
- **Weekly reminder** to save a `.bcastle` backup. It can be snoozed for a week or turned off.
- Night, candle, ambient sounds, cursor trail, animations, Spanish and English, three performance levels and six 8-bit desktop icons.
- **How it works:** a guide with search in the lower-left corner of every screen (also F1 or ?).

### Password and recovery code

One user per computer, with one password and no username. The first time, you create the password and the app shows a recovery code once. If you remember your password, change it in the library with **Change the password**, and the code stays the same. If you forget it, change it with the code, and then you get a new code. **If you lose both the password and the code, your writing can't be recovered**, because it's encrypted.

The gates close by themselves after some minutes without activity (you choose how long in the app).

### How it's encrypted

- Creating the password generates a random 256-bit master key.
- That key is stored wrapped twice with **AES-256-GCM**: once under a key derived from your password and once under a key derived from the recovery code, both with **scrypt** (N = 2^17, r = 8, p = 1, random 16-byte salt).
- Each writing, version, note and book is its own file encrypted with **AES-256-GCM** (random 12-byte IV). File names are HMAC-SHA256, so no titles show.
- Everything uses Node's `crypto` module (OpenSSL/BoringSSL). No hand-rolled cryptography.
- `.bcastle` backups use AES-256-GCM with PBKDF2-SHA256 (600,000 rounds) from WebCrypto.
- Only preferences stay unencrypted: language, sound, icon, performance, lock time, spellcheck language and the backup reminder dates, so the gates can show in your language. The trash is encrypted like everything else.

Data lives in `%APPDATA%\Books' Castle\vault`. Uninstalling the app leaves that folder in place.

**Important limit:** encryption protects your files, not your screen. Any person or AI that can see your screen can read what you write.

### Offline

- Fonts, PDF.js, jsPDF, nspell and the dictionaries are bundled in the app. Word (.docx) files are built inside the app, with no external library.
- The window only loads the app's own files; every internet request is cancelled, and the Content Security Policy blocks connections too.
- The installed version has no developer tools, no new windows and no navigation to other sites. The window has no access to Node.

### Install

Run `BooksCastle-Setup-1.0.0.exe`. You can choose the folder. The installer isn't signed, so Windows SmartScreen may warn the first time: click **More info** and then **Run anyway**.

### Build from source

You need Node.js 20 or newer.

```
npm install
npm run vendor      # copies fonts, PDF.js, jsPDF, nspell, dictionaries and icons into app/
npm run port        # turns prototipo/index.html into app/renderer/index.html
npm test            # encrypted vault tests
sh test/e2e.sh      # end-to-end tests (Linux, needs xvfb)
npm start           # opens the app
npm run dist        # builds dist/BooksCastle-Setup-<version>.exe
```

`npm run dist` works on Windows and on Linux without Wine: electron-builder builds the app, `resedit` sets the icon and NSIS builds the installer (`build/installer.nsi`).

### License

MIT. Copyright (c) 2026 Jesús Fazza. Made by Jesús Fazza with Claude Duet. See `LICENSE`. Third-party components (PDF.js, jsPDF, Electron, nspell, the dictionaries and the fonts) keep their own licenses, included in `app/renderer/vendor/`.
