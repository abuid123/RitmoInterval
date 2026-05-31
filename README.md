# ⚡ RitmoInterval

**RitmoInterval** es un temporizador de intervalos premium y móvil-primero diseñado específicamente para personas que están comenzando a correr. Ideal para entrenar con el método caminar-correr (CA-CO) cómodamente desde tu teléfono móvil.

El temporizador cuenta con una alternancia automática preestablecida de **1 minuto de trote** y **2 minutos de caminata** durante **6 series** (configurable si lo deseas).

---

## ✨ Características Premium

*   📱 **Diseño Móvil-Primero y Premium:** Interfaz de alto contraste oscura diseñada para exteriores con iluminación OLED amigable con la batería.
*   🔊 **Audio Guía Sintético (Web Audio API):** Genera sus propios pitidos (beeps) sin necesidad de internet o archivos de sonido externos que puedan fallar en la calle.
*   📳 **Alertas de Vibración (Vibration API):** Vibra en tu mano o en el bolsillo al cambiar de fase.
*   🔒 **Pantalla Siempre Activa (Screen Wake Lock API):** Evita de forma automática que tu teléfono móvil bloquee o apague la pantalla mientras estás trotando.
*   📊 **Seguimiento Visual de Series:** Indicadores dinámicos que muestran el progreso de tus repeticiones y el tiempo total.
*   ⚙️ **Personalización:** Modifica los tiempos de trote, caminata, cantidad de series y activa/desactiva los sensores según tus preferencias.

---

## 🚀 Cómo Subirlo a Git y Usarlo en tu Celular (Paso a Paso)

Para poder usarlo gratis en tu teléfono celular, la forma más rápida y limpia es usar **GitHub Pages** (que permite alojar sitios estáticos directamente desde un repositorio git público).

### Paso 1: Inicializar el repositorio local
Abre tu terminal en la carpeta del proyecto y ejecuta:

```bash
git init
git add .
git commit -m "feat: inicializar app de cronometro RitmoInterval"
```

### Paso 2: Crear el repositorio en GitHub
1. Ve a [GitHub](https://github.com) e inicia sesión.
2. Crea un nuevo repositorio **Público** llamado `ritmo-interval`.
3. Copia la URL del repositorio remoto.

### Paso 3: Vincular y subir tu código
En tu terminal, ejecuta los comandos que te proporciona GitHub (reemplazando `TU_USUARIO` con tu nombre de usuario de GitHub):

```bash
git branch -M main
git remote add origin https://github.com/TU_USUARIO/ritmo-interval.git
git push -u origin main
```

### Paso 4: Activar GitHub Pages
Una vez subido el código a GitHub:
1. Entra a la página de tu repositorio en GitHub.
2. Haz clic en la pestaña **Settings** (Ajustes) en el menú superior.
3. En el menú lateral izquierdo, haz clic en **Pages**.
4. En la sección **Build and deployment**, dentro de **Source**, selecciona `Deploy from a branch`.
5. En **Branch**, selecciona `main` y la carpeta `/ (root)`. Haz clic en **Save** (Guardar).
6. ¡Listo! En unos segundos, GitHub te proporcionará un enlace web (normalmente `https://TU_USUARIO.github.io/ritmo-interval/`).

### Paso 5: Abrir en tu Celular 🏃‍♂️
1. Abre el enlace que te dio GitHub Pages en el navegador de tu teléfono celular (Safari en iOS, Chrome en Android).
2. **Consejo Pro para Celulares:** 
   * **En iPhone/iOS:** Toca el botón de *Compartir* en Safari y selecciona **"Agregar a la pantalla de inicio"** (Add to Home Screen).
   * **En Android/Chrome:** Toca los tres puntos arriba a la derecha y selecciona **"Instalar aplicación"** o **"Añadir a pantalla de inicio"**.
   * Esto hará que se comporte y se vea exactamente como una aplicación móvil nativa a pantalla completa y sin barras de navegador.

---

## 🛠️ Archivos del Proyecto
*   [index.html](file:///Users/agustin/runner-timer/index.html): Estructura semántica y metatags para dispositivos móviles.
*   [style.css](file:///Users/agustin/runner-timer/style.css): Hoja de estilos con variables dinámicas CSS y animaciones fluidas.
*   [app.js](file:///Users/agustin/runner-timer/app.js): Lógica del cronómetro, pitidos de audio sintéticos, vibración y Screen Wake Lock.
