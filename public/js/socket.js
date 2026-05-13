// ============================================
// YumDash - Socket.io Client
// ============================================

document.addEventListener('DOMContentLoaded', function () {
  if (typeof io === 'undefined') return;

  const socket = window.socket = io();

  socket.on('connect', function () {
    console.log('Socket connected:', socket.id);
  });

  socket.on('statusUpdate', function (data) {
    // Handled per-page in tracking.ejs
    document.dispatchEvent(new CustomEvent('orderStatusUpdate', { detail: data }));
  });

  socket.on('disconnect', function () {
    console.log('Socket disconnected');
  });
});
