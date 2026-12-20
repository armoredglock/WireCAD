!include "MUI2.nsh"

Name "WireCAD 2.0.2"
OutFile "..\release\WireCAD-2.0.2-win-x64-Setup.exe"
InstallDir "$LOCALAPPDATA\WireCAD"
RequestExecutionLevel user
SetCompressor /SOLID lzma

!define MUI_ICON "..\build\icon.ico"
!define MUI_UNICON "..\build\icon.ico"

!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "WireCAD"
  ; Remove any legacy VolCAD/CirCAD/Electron installs and shortcuts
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

  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "DisplayName" "WireCAD"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "DisplayVersion" "2.0.2"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "Publisher" "Sagnik Datta"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "DisplayIcon" "$INSTDIR\WireCAD.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD" "UninstallString" '"$INSTDIR\Uninstall.exe"'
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
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\WireCAD"
SectionEnd
