// Photo Booth Experience - Multi-Page Flow with Vintage Theme

// ========================================
// State Management
// ========================================
const state = {
    currentPage: 'page-welcome',
    photos: [],
    maxPhotos: 3,
    mode: null, // 'camera' or 'upload'
    stream: null,
    currentPhotoIndex: 0
};

// ========================================
// Page Navigation
// ========================================
function showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Show target page
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
        state.currentPage = pageId;
    }
}

// ========================================
// Welcome Page
// ========================================
document.getElementById('start-btn').addEventListener('click', () => {
    showPage('page-mode');
});

// ========================================
// Mode Selection
// ========================================
document.getElementById('mode-camera').addEventListener('click', () => {
    state.mode = 'camera';
    startCameraMode();
});

document.getElementById('mode-upload').addEventListener('click', () => {
    state.mode = 'upload';
    startUploadMode();
});

// ========================================
// Camera Mode
// ========================================
async function startCameraMode() {
    showPage('page-camera-setup');

    try {
        state.stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'user'
            },
            audio: false
        });

        const video = document.getElementById('camera-video');
        video.srcObject = state.stream;
    } catch (error) {
        console.error('Camera access error:', error);
        alert('Unable to access camera. Please grant camera permissions.');
        showPage('page-mode');
    }
}

document.getElementById('ready-btn').addEventListener('click', () => {
    state.currentPhotoIndex = 0;
    startCountdown();
});

function startCountdown() {
    showPage('page-countdown');

    // Set countdown video to camera stream
    const countdownVideo = document.getElementById('countdown-video');
    if (state.stream) {
        countdownVideo.srcObject = state.stream;
    }

    const countdownNumber = document.getElementById('countdown-number');
    const countdownText = document.getElementById('countdown-text');
    const photoNum = document.getElementById('current-photo-num');

    photoNum.textContent = state.currentPhotoIndex + 1;

    let count = 3;

    const countdownMessages = [
        "Get Ready!",
        "Strike a Pose!",
        "Smile!",
        "Say Cheese!",
        "Look Great!",
        "Perfect!"
    ];

    countdownText.textContent = countdownMessages[Math.floor(Math.random() * countdownMessages.length)];

    const interval = setInterval(() => {
        countdownNumber.textContent = count;

        // Trigger animation by removing and re-adding class
        countdownNumber.style.animation = 'none';
        setTimeout(() => {
            countdownNumber.style.animation = '';
        }, 10);

        count--;

        if (count < 0) {
            clearInterval(interval);
            capturePhoto();
        }
    }, 1000);
}

function capturePhoto() {

    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('camera-canvas');

    // Set canvas dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Capture frame
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

    // Save photo
    const photoDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    state.photos.push(photoDataUrl);

    // Flash effect
    createFlash();

    // Check if we need more photos
    setTimeout(() => {
        state.currentPhotoIndex++;

        if (state.currentPhotoIndex < state.maxPhotos) {
            startCountdown();
        } else {
            // Done capturing
            stopCamera();
            showReviewPage();
        }
    }, 500);
}

function createFlash() {
    const flash = document.createElement('div');
    flash.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: white;
        z-index: 99999;
        pointer-events: none;
        animation: flashEffect 0.5s ease;
    `;

    const style = document.createElement('style');
    style.textContent = `
        @keyframes flashEffect {
            0% { opacity: 0; }
            20% { opacity: 1; }
            100% { opacity: 0; }
        }
    `;

    document.head.appendChild(style);
    document.body.appendChild(flash);

    setTimeout(() => {
        flash.remove();
        style.remove();
    }, 500);
}

function stopCamera() {
    if (state.stream) {
        state.stream.getTracks().forEach(track => track.stop());
        document.getElementById('camera-video').srcObject = null;
        state.stream = null;
    }
}

// ========================================
// Upload Mode
// ========================================
function startUploadMode() {
    state.currentPhotoIndex = 0;
    updateUploadUI();
    showPage('page-upload');
}

function updateUploadUI() {
    document.getElementById('upload-photo-num').textContent = state.currentPhotoIndex + 1;

    // Update dots
    const dots = document.querySelectorAll('.upload-progress-dots .dot');
    dots.forEach((dot, index) => {
        if (index < state.photos.length) {
            dot.classList.add('filled');
        } else {
            dot.classList.remove('filled');
        }
    });

    // Update preview images
    state.photos.forEach((photo, index) => {
        const previewImg = document.getElementById(`upload-preview-${index}`);
        if (previewImg) {
            previewImg.src = photo;
        }
    });
}

document.getElementById('file-input').addEventListener('change', (e) => {
    const files = Array.from(e.target.files).slice(0, state.maxPhotos);

    if (files.length === 0) return;

    // Process all selected files
    let filesProcessed = 0;
    files.forEach((file, index) => {
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
                state.photos.push(event.target.result);
                filesProcessed++;

                // Update UI after each file is loaded
                updateUploadUI();

                // When all files are processed, go to review
                if (filesProcessed === files.length && state.photos.length >= state.maxPhotos) {
                    showReviewPage();
                }
            };
            reader.readAsDataURL(file);
        }
    });

    // Reset input
    e.target.value = '';
});

// Drag and drop support
const uploadZone = document.querySelector('.upload-zone');
uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();

    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
            state.photos.push(event.target.result);
            state.currentPhotoIndex++;

            if (state.currentPhotoIndex < state.maxPhotos) {
                updateUploadUI();
            } else {
                showReviewPage();
            }
        };
        reader.readAsDataURL(file);
    }
});

// ========================================
// Review Page
// ========================================
function showReviewPage() {
    // Populate review images
    state.photos.forEach((photo, index) => {
        const img = document.getElementById(`review-img-${index}`);
        if (img) {
            img.src = photo;
        }
    });

    showPage('page-review');
}

document.getElementById('print-btn').addEventListener('click', () => {
    generateStrip();
    showPrintingAnimation();
});

document.getElementById('retake-btn').addEventListener('click', () => {
    resetApp();
});

// ========================================
// Photo Strip Generation - VINTAGE STYLE
// ========================================
function generateStrip() {
    const canvas = document.getElementById('strip-canvas');
    const ctx = canvas.getContext('2d');

    // Strip dimensions
    const stripWidth = 400;
    const photoHeight = 500;
    const spacing = 20;
    const padding = 30;
    const headerHeight = 80;
    const footerHeight = 60;

    const stripHeight = padding + headerHeight + (photoHeight * 3) + (spacing * 2) + footerHeight + padding;

    canvas.width = stripWidth;
    canvas.height = stripHeight;

    // Vintage sepia background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, stripHeight);
    gradient.addColorStop(0, '#6b4423');
    gradient.addColorStop(0.5, '#3d2817');
    gradient.addColorStop(1, '#2a1810');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, stripWidth, stripHeight);

    // Brass/golden border
    ctx.fillStyle = '#c5a572';
    ctx.fillRect(12, 12, stripWidth - 24, stripHeight - 24);

    // Aged paper inner background
    ctx.fillStyle = '#e8d5b7';
    ctx.fillRect(18, 18, stripWidth - 36, stripHeight - 36);

    // Add subtle texture
    ctx.fillStyle = 'rgba(107, 68, 35, 0.03)';
    for (let i = 0; i < stripHeight; i += 4) {
        if (Math.random() > 0.5) {
            ctx.fillRect(18, 18 + i, stripWidth - 36, 2);
        }
    }

    // Header text (vintage style)
    ctx.fillStyle = '#3d2817';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ PHOTO BOOTH ★', stripWidth / 2, 55);

    // Decorative line
    ctx.strokeStyle = '#c5a572';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60, 70);
    ctx.lineTo(stripWidth - 60, 70);
    ctx.stroke();

    // Date (vintage format)
    ctx.font = '12px "Courier New", monospace';
    ctx.fillStyle = '#6b4423';
    const date = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    ctx.fillText(date.toUpperCase(), stripWidth / 2, 88);

    // Load and draw photos with vintage filter
    let currentY = padding + headerHeight;
    const photoPromises = state.photos.map((photoDataUrl, index) => {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const photoWidth = stripWidth - (padding * 2);
                const dy = currentY + (index * (photoHeight + spacing));

                // Photo background (cream)
                ctx.fillStyle = '#f4e9d9';
                ctx.fillRect(padding, dy, photoWidth, photoHeight);

                // Draw photo (cover fit)
                const scale = Math.max(photoWidth / img.width, photoHeight / img.height);
                const scaledWidth = img.width * scale;
                const scaledHeight = img.height * scale;
                const dx = padding + (photoWidth - scaledWidth) / 2;
                const ddy = dy + (photoHeight - scaledHeight) / 2;

                // Apply vintage sepia filter
                ctx.save();
                ctx.filter = 'sepia(0.35) contrast(1.15) brightness(1.05)';
                ctx.drawImage(img, dx, ddy, scaledWidth, scaledHeight);
                ctx.restore();

                // Photo border (brass)
                ctx.strokeStyle = '#c5a572';
                ctx.lineWidth = 3;
                ctx.strokeRect(padding, dy, photoWidth, photoHeight);

                // Inner shadow effect
                ctx.strokeStyle = 'rgba(61, 40, 23, 0.2)';
                ctx.lineWidth = 1;
                ctx.strokeRect(padding + 2, dy + 2, photoWidth - 4, photoHeight - 4);

                resolve();
            };
            img.src = photoDataUrl;
        });
    });

    // Footer
    Promise.all(photoPromises).then(() => {
        const footerY = stripHeight - footerHeight;

        // Decorative line
        ctx.strokeStyle = '#c5a572';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(60, footerY + 10);
        ctx.lineTo(stripWidth - 60, footerY + 10);
        ctx.stroke();

        // Footer text
        ctx.fillStyle = '#6b4423';
        ctx.font = '11px "Courier New", monospace';
        ctx.fillText('★ MEMORIES FOREVER ★', stripWidth / 2, footerY + 30);
        ctx.font = 'italic 10px Georgia, serif';
        ctx.fillStyle = '#8b7355';
        ctx.fillText('Vintage Photo Booth Experience', stripWidth / 2, footerY + 48);

        // Copy to final canvas
        const finalCanvas = document.getElementById('final-strip-canvas');
        finalCanvas.width = canvas.width;
        finalCanvas.height = canvas.height;
        const finalCtx = finalCanvas.getContext('2d');
        finalCtx.drawImage(canvas, 0, 0);
    });
}

// ========================================
// Printing Animation
// ========================================
function showPrintingAnimation() {
    showPage('page-printing');

    const statusText = document.getElementById('printing-status');
    const messages = [
        'Developing photography...',
        'Applying vintage tones...',
        'Adding classic touches...',
        'Almost ready...',
        'Perfect!'
    ];

    let messageIndex = 0;
    const messageInterval = setInterval(() => {
        if (messageIndex < messages.length) {
            statusText.textContent = messages[messageIndex];
            messageIndex++;
        }
    }, 600);

    // After animation completes, show result
    setTimeout(() => {
        clearInterval(messageInterval);
        showPage('page-result');
    }, 3500);
}

// ========================================
// Final Actions
// ========================================
document.getElementById('download-btn').addEventListener('click', () => {
    const canvas = document.getElementById('final-strip-canvas');
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);

    const link = document.createElement('a');
    const timestamp = new Date().getTime();
    link.download = `vintage-photo-booth-${timestamp}.jpg`;
    link.href = dataUrl;
    link.click();

    // Vintage confetti effect
    createVintageConfetti();
});

document.getElementById('create-another-btn').addEventListener('click', () => {
    resetApp();
});

function createVintageConfetti() {
    const confettiCount = 50;
    const vintageColors = ['#c5a572', '#8b7355', '#6b4423', '#e8d5b7', '#b87333'];

    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        const color = vintageColors[Math.floor(Math.random() * vintageColors.length)];
        const startX = Math.random() * window.innerWidth;
        const duration = 2 + Math.random() * 2;
        const delay = Math.random() * 0.5;

        confetti.style.cssText = `
            position: fixed;
            top: -20px;
            left: ${startX}px;
            width: 10px;
            height: 10px;
            background: ${color};
            z-index: 99999;
            pointer-events: none;
            animation: confettiFall ${duration}s ease-out ${delay}s forwards;
        `;

        document.body.appendChild(confetti);

        setTimeout(() => confetti.remove(), (duration + delay) * 1000 + 100);
    }

    // Add animation style
    if (!document.getElementById('confetti-style')) {
        const style = document.createElement('style');
        style.id = 'confetti-style';
        style.textContent = `
            @keyframes confettiFall {
                0% {
                    transform: translateY(0) rotate(0deg);
                    opacity: 1;
                }
                100% {
                    transform: translateY(${window.innerHeight + 20}px) rotate(720deg);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

// ========================================
// Reset Function
// ========================================
function resetApp() {
    // Stop camera if running
    stopCamera();

    // Reset state
    state.photos = [];
    state.currentPhotoIndex = 0;
    state.mode = null;

    // Reset UI
    const dots = document.querySelectorAll('.upload-progress-dots .dot');
    dots.forEach(dot => dot.classList.remove('filled'));

    // Return to welcome
    showPage('page-welcome');
}

// ========================================
// Initialize
// ========================================
console.log('📸 Vintage Photo Booth Ready!');
