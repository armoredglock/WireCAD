SetCompressor /SOLID lzma
!define MULTIUSER_EXECUTIONLEVEL Highest
!define MULTIUSER_MUI
!define MULTIUSER_INSTALLMODE_COMMANDLINE
!define MULTIUSER_INSTALLMODE_INSTDIR "WireCAD"
!define MULTIUSER_INSTALLMODE_DEFAULT_REGISTRY_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD"
!define MULTIUSER_INSTALLMODE_DEFAULT_REGISTRY_VALUENAME "InstallLocation"
!define MULTIUSER_INSTALLMODE_INSTDIR_REGISTRY_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD"
!define MULTIUSER_INSTALLMODE_INSTDIR_REGISTRY_VALUENAME "InstallLocation"
!define MULTIUSER_USE_PROGRAMFILES64

!include "MultiUser.nsh"
!include "MUI2.nsh"

Name "WireCAD 2.0.5"
OutFile "..\release\WireCAD-2.0.5-win-x64-Setup.exe"
BrandingText "WireCAD 2.0.5"
VIProductVersion "2.0.5.0"
VIAddVersionKey "ProductName" "WireCAD"
VIAddVersionKey "CompanyName" "Sagnik Datta"
VIAddVersionKey "FileDescription" "WireCAD Installer (MultiUser)"
VIAddVersionKey "FileVersion" "2.0.5.0"
VIAddVersionKey "LegalCopyright" "Copyright (c) 2026 Sagnik Datta"

!define MUI_ICON "..\build\icon.ico"
!define MUI_UNICON "..\build\icon.ico"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "..\build\installer_header.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "..\build\installer_header.bmp"
!define MUI_FINISHPAGE_RUN "$INSTDIR\WireCAD.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Run WireCAD"

!insertmacro MULTIUSER_PAGE_INSTALLMODE
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  !insertmacro MULTIUSER_INIT
FunctionEnd

Function un.onInit
  !insertmacro MULTIUSER_UNINIT
FunctionEnd

Section "WireCAD"
  ; Remove any legacy VolCAD/CirCAD installs and shortcuts
  RMDir /r "$LOCALAPPDATA\VolCAD"
  RMDir /r "$LOCALAPPDATA\Programs\VolCAD"
  RMDir /r "$LOCALAPPDATA\Programs\CirCAD"
  Delete "$DESKTOP\VolCAD.lnk"
  RMDir /r "$SMPROGRAMS\VolCAD"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VolCAD"

  SetOutPath "$INSTDIR"
  File "/oname=WireCAD.exe" "target\x86_64-pc-windows-gnu\release\wirecad.exe"
  File "/oname=WireCAD.ico" "..\build\icon.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  Delete "$DESKTOP\WireCAD.lnk"
  CreateShortcut "$DESKTOP\WireCAD.lnk" "$INSTDIR\WireCAD.exe" "" "$INSTDIR\WireCAD.ico" 0
  CreateDirectory "$SMPROGRAMS\WireCAD"
  CreateShortcut "$SMPROGRAMS\WireCAD\WireCAD.lnk" "$INSTDIR\WireCAD.exe" "" "$INSTDIR\WireCAD.ico" 0
  CreateShortcut "$SMPROGRAMS\WireCAD\Uninstall WireCAD.lnk" "$INSTDIR\Uninstall.exe"

  WriteRegStr SHCTX "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "DisplayName" "WireCAD"
  WriteRegStr SHCTX "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "DisplayVersion" "2.0.5"
  WriteRegStr SHCTX "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "Publisher" "Sagnik Datta"
  WriteRegStr SHCTX "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "DisplayIcon" "$INSTDIR\WireCAD.ico"
  WriteRegStr SHCTX "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "InstallLocation" "$INSTDIR"
  WriteRegStr SHCTX "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  ExecWait '"$SYSDIR\ie4uinit.exe" -show'
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\WireCAD.exe"
  Delete "$INSTDIR\WireCAD.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\WireCAD.lnk"
  Delete "$SMPROGRAMS\WireCAD\WireCAD.lnk"
  Delete "$SMPROGRAMS\WireCAD\Uninstall WireCAD.lnk"
  RMDir "$SMPROGRAMS\WireCAD"
  DeleteRegKey SHCTX "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD"
SectionEnd
