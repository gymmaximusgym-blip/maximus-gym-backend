const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Almacenar tokens en memoria (NOTA: Se borrará al reiniciar Render. Usar DB en producción)
let deviceTokens = new Set();

// Ruta para registrar un dispositivo
app.post('/api/register-device', (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({ error: 'Token requerido' });
  }

  deviceTokens.add(token);
  console.log(`✅ Dispositivo registrado: ${token}`);
  console.log(`📊 Total de dispositivos: ${deviceTokens.size}`);

  res.json({
    success: true,
    message: 'Dispositivo registrado correctamente',
    totalDevices: deviceTokens.size,
  });
});

// Ruta para enviar notificaciones a todos los dispositivos
app.post('/api/send-notification', async (req, res) => {
  const { title, body, password } = req.body;

  // Verificar contraseña
  if (password !== 'maximus2026') {
    return res.status(401).json({ error: 'Contraseña incorrecta' });
  }

  if (!title || !body) {
    return res.status(400).json({ error: 'Título y mensaje requeridos' });
  }

  if (deviceTokens.size === 0) {
    return res.status(400).json({ 
      error: 'No hay dispositivos registrados',
      devicesCount: 0 
    });
  }

  console.log(`\n📢 Enviando notificación a ${deviceTokens.size} dispositivos...`);
  console.log(`Título: ${title}`);
  console.log(`Mensaje: ${body}\n`);

  // Convertir Set a Array
  const tokensArray = Array.from(deviceTokens);
  const messages = [];
  const failedTokens = [];

  // Preparar mensajes para Expo Push
  tokensArray.forEach(token => {
    messages.push({
      to: token,
      sound: 'default',
      title: title,
      body: body,
      data: { timestamp: new Date().toISOString() },
      priority: 'high',
    });
  });

  // Función para dividir en chunks de 100 (Límite de Expo)
  const chunkArray = (array, size) => {
    const result = [];
    for (let i = 0; i < array.length; i += size) {
      result.push(array.slice(i, i + size));
    }
    return result;
  };

  const chunks = chunkArray(messages, 100);

  try {
    // Enviar cada chunk a Expo Push API
    for (const chunk of chunks) {
      const response = await axios.post('https://exp.host/--/api/v2/push/send', chunk, {
        headers: {
          'Accept': 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      });

      console.log('✅ Respuesta de Expo Push API recibida.');

      // CORRECCIÓN: Acceder a response.data.data (Estructura de Expo)
      if (response.data && response.data.data && Array.isArray(response.data.data)) {
        response.data.data.forEach((result, index) => {
          if (result.status === 'error') {
            // Identificar qué token falló en este chunk
            const failedToken = chunk[index].to;
            console.log(`⚠️ Error en token: ${failedToken} - ${result.message}`);
            failedTokens.push({
              token: failedToken,
              error: result.message,
            });
          }
        });
      }
    }

    // Remover tokens inválidos de la memoria
    if (failedTokens.length > 0) {
      console.log(`🧹 Eliminando ${failedTokens.length} tokens inválidos...`);
      failedTokens.forEach(({ token }) => {
        deviceTokens.delete(token);
      });
    }

    res.json({
      success: true,
      message: 'Notificación enviada correctamente',
      sentTo: deviceTokens.size,
      failed: failedTokens.length,
      failedTokens: failedTokens,
    });
  } catch (error) {
    console.error('❌ Error enviando notificación:', error.message);
    res.status(500).json({
      error: 'Error enviando notificación',
      details: error.message,
    });
  }
});

// Ruta para obtener estadísticas
app.get('/api/stats', (req, res) => {
  res.json({
    registeredDevices: deviceTokens.size,
    devices: Array.from(deviceTokens),
  });
});

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    registeredDevices: deviceTokens.size,
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor Maximus Gym Backend iniciado en puerto ${PORT}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
});
