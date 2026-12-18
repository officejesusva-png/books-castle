; Books' Castle · instalador / installer (NSIS 3, MUI2)
; Lo compila tools/build-win.js con: makensis -DVERSION=... -DSRC=... -DOUTFILE=... build/installer.nsi
; Built by tools/build-win.js.

Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
RequestExecutionLevel user

!define APPNAME "Books' Castle"
!define EXE "BooksCastle.exe"
!define REGKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\BooksCastle"
!define PUBLISHER "Jesús Fazza"

Name "${APPNAME}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\${APPNAME}"
InstallDirRegKey HKCU "${REGKEY}" "InstallLocation"
BrandingText "${APPNAME} · by Jesús Fazza"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=0 "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=0 "CompanyName" "${PUBLISHER}"
VIAddVersionKey /LANG=0 "LegalCopyright" "Copyright (c) 2026 Jesús Fazza. MIT License."
VIAddVersionKey /LANG=0 "FileDescription" "${APPNAME} installer"
VIAddVersionKey /LANG=0 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=0 "ProductVersion" "${VERSION}"

!include "MUI2.nsh"
!include "LogicLib.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "sidebar.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "sidebar.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_ALLLANGUAGES

; 1. Bienvenida / welcome
!define MUI_WELCOMEPAGE_TITLE "$(bcWelTitle)"
!define MUI_WELCOMEPAGE_TEXT "$(bcWelText)"
!insertmacro MUI_PAGE_WELCOME

; 2. La bienvenida completa y la licencia MIT / full welcome text and MIT license
!define MUI_PAGE_HEADER_TEXT "$(bcLicHead)"
!define MUI_PAGE_HEADER_SUBTEXT "$(bcLicSub)"
!define MUI_LICENSEPAGE_TEXT_TOP "$(bcLicTop)"
!define MUI_LICENSEPAGE_TEXT_BOTTOM "$(bcLicBottom)"
!define MUI_LICENSEPAGE_BUTTON "$(^NextBtn)"
!insertmacro MUI_PAGE_LICENSE "$(bcLicense)"

; 3. Carpeta de instalación / install folder
!insertmacro MUI_PAGE_DIRECTORY

; 4. Instalar / install
!insertmacro MUI_PAGE_INSTFILES

; 5. Final / finish
!define MUI_FINISHPAGE_TITLE "$(bcFinTitle)"
!define MUI_FINISHPAGE_TEXT "$(bcFinText)"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "$(bcFinRun)"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "$(bcUnFinTitle)"
!define MUI_FINISHPAGE_TEXT "$(bcUnFinText)"
!insertmacro MUI_UNPAGE_FINISH

!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "English"

LicenseLangString bcLicense ${LANG_SPANISH} "license_es.txt"
LicenseLangString bcLicense ${LANG_ENGLISH} "license_en.txt"

LangString bcWelTitle ${LANG_SPANISH} "Bienvenido a Books' Castle"
LangString bcWelTitle ${LANG_ENGLISH} "Welcome to Books' Castle"
LangString bcWelText ${LANG_SPANISH} "Un lugar para escribir con todo cifrado, dentro de una app que no se conecta a internet, y para tener otra forma de leer.$\r$\n$\r$\nEn la siguiente pantalla está todo lo que conviene saber antes de empezar, con la licencia.$\r$\n$\r$\nHecha por Jesús Fazza con Claude Duet · diciembre de 2026"
LangString bcWelText ${LANG_ENGLISH} "A place to write with everything encrypted, inside an app that never connects to the internet, and a different way to read.$\r$\n$\r$\nThe next screen has everything worth knowing before you start, with the license.$\r$\n$\r$\nMade by Jesús Fazza with Claude Duet · December 2026"
LangString bcLicHead ${LANG_SPANISH} "Antes de empezar"
LangString bcLicHead ${LANG_ENGLISH} "Before you start"
LangString bcLicSub ${LANG_SPANISH} "Lee esto: habla de tu contraseña y de tu código de recuperación."
LangString bcLicSub ${LANG_ENGLISH} "Please read this: it's about your password and your recovery code."
LangString bcLicTop ${LANG_SPANISH} "Bienvenida y licencia de Books' Castle"
LangString bcLicTop ${LANG_ENGLISH} "Books' Castle welcome and license"
LangString bcLicBottom ${LANG_SPANISH} "Books' Castle es software libre con licencia MIT. Haz clic en Siguiente para elegir dónde instalarla."
LangString bcLicBottom ${LANG_ENGLISH} "Books' Castle is free software under the MIT license. Click Next to choose where to install it."
LangString bcFinTitle ${LANG_SPANISH} "Books' Castle está lista"
LangString bcFinTitle ${LANG_ENGLISH} "Books' Castle is ready"
LangString bcFinText ${LANG_SPANISH} "Al abrirla por primera vez crearás tu contraseña y verás tu código de recuperación. Guárdalo en un lugar seguro."
LangString bcFinText ${LANG_ENGLISH} "The first time you open it, you'll create your password and see your recovery code. Keep it somewhere safe."
LangString bcFinRun ${LANG_SPANISH} "Abrir Books' Castle"
LangString bcFinRun ${LANG_ENGLISH} "Open Books' Castle"
LangString bcUnFinTitle ${LANG_SPANISH} "Books' Castle se desinstaló"
LangString bcUnFinTitle ${LANG_ENGLISH} "Books' Castle was uninstalled"
LangString bcUnFinText ${LANG_SPANISH} "Tus escritos cifrados siguen en tu computador, en la carpeta de datos de Books' Castle, por si la vuelves a instalar."
LangString bcUnFinText ${LANG_ENGLISH} "Your encrypted writing is still on your computer, in the Books' Castle data folder, in case you install it again."
LangString bcRunning ${LANG_SPANISH} "Books' Castle está abierta. Ciérrala y haz clic en Aceptar para seguir."
LangString bcRunning ${LANG_ENGLISH} "Books' Castle is open. Close it and click OK to continue."

Function .onInit
  !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
FunctionEnd

Section "Books' Castle" SecMain
  SectionIn RO
  SetOutPath "$INSTDIR"
  ; Si la app está abierta, sus archivos no se pueden reemplazar. If the app is open, its files can't be replaced.
bcRetry:
  ClearErrors
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    FileOpen $0 "$INSTDIR\${EXE}" a
    ${If} ${Errors}
      MessageBox MB_OKCANCEL|MB_ICONINFORMATION "$(bcRunning)" IDOK bcRetry
      Abort
    ${EndIf}
    FileClose $0
  ${EndIf}
  File /r "${SRC}\*.*"
  File "license_es.txt"
  File "license_en.txt"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  ; La carpeta de trabajo del acceso directo es $OUTPATH. The shortcut's working folder is $OUTPATH.
  SetOutPath "$INSTDIR"
  CreateShortCut "$DESKTOP\Books' Castle.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateShortCut "$SMPROGRAMS\Books' Castle.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0

  WriteRegStr HKCU "${REGKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${REGKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${REGKEY}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "${REGKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKCU "${REGKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${REGKEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${REGKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${REGKEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${REGKEY}" "EstimatedSize" ${SIZE_KB}
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Books' Castle.lnk"
  Delete "$SMPROGRAMS\Books' Castle.lnk"
  ; Solo se borra la carpeta del programa. Los datos cifrados (en %APPDATA%\Books' Castle) se quedan.
  ; Only the program folder is removed. The encrypted data (in %APPDATA%\Books' Castle) stays.
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${REGKEY}"
SectionEnd
