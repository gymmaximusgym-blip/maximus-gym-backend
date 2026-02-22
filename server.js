const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Almacenar tokens de dispositivos registrados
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

  const messages = [];
  const failedTokens = [];

  // Preparar mensajes para Expo Push
  for (const token of deviceTokens) {
    messages.push({
      to: token,
      sound: 'default',
      title: title,
      body: body,
      data: {
        timestamp: new Date().toISOString(),
      },
      badge: 1,
      priority: 'high',
    });
  }

  try {
    // Enviar a Expo Push API
    const response = await axios.post('https://exp.host/--/api/v2/push/send', messages, {
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    console.log('✅ Respuesta de Expo Push API:');
    console.log(JSON.stringify(response.data, null, 2));

    // Procesar respuestas
    if (response.data && Array.isArray(response.data)) {
      response.data.forEach((result, index) => {
        if (result.status === 'error') {
          failedTokens.push({
            token: Array.from(deviceTokens)[index],
            error: result.message,
          });
        }
      });
    }

    // Remover tokens inválidos
    failedTokens.forEach(({ token }) => {
      deviceTokens.delete(token);
    });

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
  console.log(`\n✅ Endpoints disponibles:`);
  console.log(`   POST /api/register-device - Registrar dispositivo`);
  console.log(`   POST /api/send-notification - Enviar notificación`);
  console.log(`   GET /api/stats - Ver estadísticas`);
  console.log(`   GET /api/health - Estado del servidor\n`);
});
