# Práctica de laboratorio del gemelo digital

La práctica añade un panel en React, una API FastAPI y una bitácora en PostgreSQL. El panel y la interfaz Streamlit ejecutan el mismo motor ABS–SD de `motor/model.py` mediante `motor.ui.run_simulation`. La interfaz original de operaciones, 3D y aprendizaje automático se sigue abriendo con `python -m motor.ui` en el puerto 8765.

## Ejecución local

Con Python 3.11, Node.js 24 y PostgreSQL, crea una base para la práctica y ejecuta desde la raíz del repositorio en PowerShell:

```powershell
python -m pip install -r requirements.txt
npm.cmd ci --prefix frontend
npm.cmd run build --prefix frontend
$env:DATABASE_URL = 'postgresql://USUARIO:CONTRASEÑA@127.0.0.1:5432/BASE'
python -m laboratorio.init_db
python -m uvicorn laboratorio.api:app --no-access-log
```

Abre <http://127.0.0.1:8000/> para el panel o <http://127.0.0.1:8000/docs> para consultar la API. En otra terminal, configura la misma variable `DATABASE_URL` y ejecuta `python -m streamlit run streamlit_app.py`. Por defecto, Streamlit abre en <http://localhost:8501/>.

En el panel, prueba «Modo oscuro», «Modo claro», «Cambia a inglés» o «Switch to Spanish». La voz utiliza el reconocimiento del navegador y requiere HTTPS o localhost, permiso para usar el micrófono y un navegador compatible. La bitácora del panel muestra eventos del identificador aleatorio guardado en ese navegador. PostgreSQL conserva la fecha, la acción, el canal y, si corresponde, el valor de la acción. Los mensajes y el audio quedan fuera de la bitácora. Los eventos de Streamlit se guardan bajo un identificador propio de su sesión.

El asistente reconoce órdenes y preguntas frecuentes en ambos idiomas mediante reglas. Los [términos de Gemini API](https://ai.google.dev/gemini-api/terms) restringen su uso en aplicaciones que puedan usar menores de 18 años.

## Despliegue gratuito

En Render, crea un [Blueprint](https://dashboard.render.com/select-repo?type=blueprint), selecciona este repositorio y la rama `practica-laboratorio`. El archivo `render.yaml` define la web React con FastAPI, el motor Streamlit y una base PostgreSQL compartida en planes gratuitos. Después del despliegue, el panel de Render muestra las dos URL. Comprueba `/api/health` en la primera y `/_stcore/health` en la segunda.

La [base gratuita de Render](https://render.com/docs/free) vence a los 30 días. Para conservar la bitácora después de ese plazo, el servicio admite una conexión PostgreSQL externa mediante `DATABASE_URL`.

## Dataset

[NHAMCS 2022](../datos/nhamcs/ed2022-stata.zip) y su [script de lectura Stata](../datos/nhamcs/ed2022.do) se incluyen en el repositorio. Se usan para el módulo de aprendizaje automático. Las simulaciones de la práctica generan episodios sintéticos en función de la semilla y la demanda.
