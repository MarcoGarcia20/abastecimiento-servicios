@echo off

echo ========================================================
echo    Servicio de Abastecimiento - Rubro Lacteos (Java 25)
echo ========================================================

rem 1. Priorizar Java 25 si esta instalado
if exist "%ProgramFiles%\Java\jdk-25.0.4.1\bin\java.exe" (
    set "JAVA_HOME=%ProgramFiles%\Java\jdk-25.0.4.1"
) else if exist "%ProgramFiles%\Java\jdk-19\bin\java.exe" (
    set "JAVA_HOME=%ProgramFiles%\Java\jdk-19"
) else if exist "%ProgramFiles%\Java\latest\bin\java.exe" (
    set "JAVA_HOME=%ProgramFiles%\Java\latest"
)

if defined JAVA_HOME (
    set "PATH=%JAVA_HOME%\bin;%PATH%"
    echo [OK] Usando Java desde: %JAVA_HOME%
)

rem 2. Detectar Maven si no esta en PATH
where mvn >nul 2>nul
if errorlevel 1 goto check_maven
goto start_app

:check_maven
if exist "%ProgramFiles%\NetBeans-16\netbeans\java\maven\bin\mvn.cmd" (
    set "PATH=%ProgramFiles%\NetBeans-16\netbeans\java\maven\bin;%PATH%"
    echo [OK] Maven detectado en NetBeans.
    goto start_app
)
echo [ERROR] No se encontro Maven en el sistema.
pause
exit /b 1

:start_app
echo [INFO] Iniciando el servicio Spring Boot...
call mvn spring-boot:run
pause
