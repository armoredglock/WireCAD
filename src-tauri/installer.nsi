!include "MUI2.nsh"

Name "VolCAD 2.0.2"
OutFile "..\release\VolCAD-2.0.2-win-x64-Setup.exe"
InstallDir "$LOCALAPPDATA\VolCAD"
RequestExecutionLevel user
SetCompressor /SOLID lzma

!define MUI_ICON "..\build\icon.ico"
!define MUI_UNICON "..\build\icon.ico"

!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "VolCAD"
  ; Remove any legacy Electron installs so shortcuts/associations never launch stale Electron builds
  RMDir /r "$LOCALAPPDATA\Programs\VolCAD"
  RMDir /r "$LOCALAPPDATA\Programs\CirCAD"

  SetOutPath "$INSTDIR"
  File "/oname=VolCAD.exe" "target\x86_64-pc-windows-gnu\release\volcad.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateShortcut "$DESKTOP\VolCAD.lnk" "$INSTDIR\VolCAD.exe"
  CreateDirectory "$SMPROGRAMS\VolCAD"
  CreateShortcut "$SMPROGRAMS\VolCAD\VolCAD.lnk" "$INSTDIR\VolCAD.exe"
  CreateShortcut "$SMPROGRAMS\VolCAD\Uninstall VolCAD.lnk" "$INSTDIR\Uninstall.exe"

  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VolCAD" "DisplayName" "VolCAD"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VolCAD" "DisplayVersion" "2.0.2"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VolCAD" "Publisher" "Sagnik Datta"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VolCAD" "DisplayIcon" "$INSTDIR\VolCAD.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VolCAD" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\VolCAD.exe"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\VolCAD.lnk"
  Delete "$SMPROGRAMS\VolCAD\VolCAD.lnk"
  Delete "$SMPROGRAMS\VolCAD\Uninstall VolCAD.lnk"
  RMDir "$SMPROGRAMS\VolCAD"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VolCAD"
SectionEnd
