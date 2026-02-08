/**
 * Upscaler Pro - Simple, reliable image enhancement
 * Designed to work on iPhone Safari without crashes
 */

(function() {
    'use strict';

    // State
    let originalImage = null;
    let enhancedCanvas = null;
    let currentFileName = '';
    let settings = {
        scale: 2,
        sharpness: 50,
        noise: 30,
        detail: 50
    };

    // Elements
    const uploadScreen = document.getElementById('uploadScreen');
    const editorScreen = document.getElementById('editorScreen');
    const uploadBox = document.getElementById('uploadBox');
    const fileInput = document.getElementById('fileInput');
    const previewCanvas = document.getElementById('previewCanvas');
    const fileName = document.getElementById('fileName');
    const backBtn = document.getElementById('backBtn');
    const exportBtn = document.getElementById('exportBtn');
    const showOriginal = document.getElementById('showOriginal');
    const showEnhanced = document.getElementById('showEnhanced');
    const processingOverlay = document.getElementById('processingOverlay');
    const progressText = document.getElementById('progressText');

    // Initialize
    function init() {
        // Upload handlers - multiple ways to ensure it works on iOS
        uploadBox.addEventListener('click', openFilePicker);
        uploadBox.addEventListener('touchend', function(e) {
            e.preventDefault();
            openFilePicker();
        });
        
        fileInput.addEventListener('change', handleFileSelect);

        // Back button
        backBtn.addEventListener('click', goBack);

        // Export button
        exportBtn.addEventListener('click', exportImage);

        // Compare buttons
        showOriginal.addEventListener('click', function() {
            showOriginal.classList.add('active');
            showEnhanced.classList.remove('active');
            displayOriginal();
        });

        showEnhanced.addEventListener('click', function() {
            showEnhanced.classList.add('active');
            showOriginal.classList.remove('active');
            displayEnhanced();
        });

        // Scale buttons
        document.querySelectorAll('.scale-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.scale-btn').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                settings.scale = parseInt(this.dataset.scale);
                processImage();
            });
        });

        // Sliders
        setupSlider('sharpness');
        setupSlider('noise');
        setupSlider('detail');

        console.log('Upscaler Pro initialized');
    }

    function setupSlider(name) {
        const slider = document.getElementById(name);
        const valueDisplay = document.getElementById(name + 'Value');
        
        slider.addEventListener('input', function() {
            settings[name] = parseInt(this.value);
            valueDisplay.textContent = this.value;
        });

        slider.addEventListener('change', function() {
            processImage();
        });
    }

    function openFilePicker() {
        fileInput.click();
    }

    function handleFileSelect(e) {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Please select an image file');
            return;
        }

        currentFileName = file.name;
        loadImage(file);
    }

    function loadImage(file) {
        showProcessing('Loading image...');

        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                originalImage = img;
                fileName.textContent = currentFileName;
                
                // Switch to editor
                uploadScreen.classList.add('hidden');
                editorScreen.classList.add('active');
                
                // Process with current settings
                processImage();
            };
            img.onerror = function() {
                hideProcessing();
                alert('Failed to load image');
            };
            img.src = e.target.result;
        };
        reader.onerror = function() {
            hideProcessing();
            alert('Failed to read file');
        };
        reader.readAsDataURL(file);
    }

    function processImage() {
        if (!originalImage) return;

        showProcessing('Upscaling...');

        // Use setTimeout to let the UI update before heavy processing
        setTimeout(function() {
            try {
                // Step 1: Upscale
                progressText.textContent = 'Upscaling ' + settings.scale + '×...';
                const upscaled = upscaleImage(originalImage, settings.scale);

                // Step 2: Enhance
                progressText.textContent = 'Enhancing...';
                enhancedCanvas = enhanceImage(upscaled, settings);

                // Display result
                displayEnhanced();
                hideProcessing();

            } catch (err) {
                console.error('Processing error:', err);
                hideProcessing();
                alert('Processing failed: ' + err.message);
            }
        }, 50);
    }

    function upscaleImage(img, scale) {
        // Create canvas at target size
        const canvas = document.createElement('canvas');
        const targetWidth = Math.min(img.width * scale, 4096); // Limit to prevent memory issues
        const targetHeight = Math.min(img.height * scale, 4096);
        
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        
        const ctx = canvas.getContext('2d');
        
        // Enable smooth scaling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Draw scaled image
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        
        return canvas;
    }

    function enhanceImage(canvas, settings) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        // Get image data
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        // Apply noise reduction if needed
        if (settings.noise > 10) {
            applyNoiseReduction(data, width, height, settings.noise / 100);
        }

        // Apply sharpening if needed
        if (settings.sharpness > 10) {
            applySharpening(data, width, height, settings.sharpness / 100);
        }

        // Apply detail enhancement
        if (settings.detail > 30) {
            applyDetailEnhancement(data, width, height, settings.detail / 100);
        }

        // Put processed data back
        ctx.putImageData(imageData, 0, 0);
        
        return canvas;
    }

    function applyNoiseReduction(data, width, height, strength) {
        // Simple box blur for noise reduction
        const radius = Math.max(1, Math.floor(strength * 2));
        const tempData = new Uint8ClampedArray(data);
        
        for (let y = radius; y < height - radius; y++) {
            for (let x = radius; x < width - radius; x++) {
                let r = 0, g = 0, b = 0, count = 0;
                
                for (let dy = -radius; dy <= radius; dy++) {
                    for (let dx = -radius; dx <= radius; dx++) {
                        const idx = ((y + dy) * width + (x + dx)) * 4;
                        r += tempData[idx];
                        g += tempData[idx + 1];
                        b += tempData[idx + 2];
                        count++;
                    }
                }
                
                const idx = (y * width + x) * 4;
                const blend = strength * 0.5;
                data[idx] = data[idx] * (1 - blend) + (r / count) * blend;
                data[idx + 1] = data[idx + 1] * (1 - blend) + (g / count) * blend;
                data[idx + 2] = data[idx + 2] * (1 - blend) + (b / count) * blend;
            }
        }
    }

    function applySharpening(data, width, height, strength) {
        const tempData = new Uint8ClampedArray(data);
        const amount = strength * 0.8;
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const idx = (y * width + x) * 4;
                
                for (let c = 0; c < 3; c++) {
                    const current = tempData[idx + c];
                    const neighbors = (
                        tempData[((y-1) * width + x) * 4 + c] +
                        tempData[((y+1) * width + x) * 4 + c] +
                        tempData[(y * width + x-1) * 4 + c] +
                        tempData[(y * width + x+1) * 4 + c]
                    ) / 4;
                    
                    const sharpened = current + (current - neighbors) * amount;
                    data[idx + c] = Math.max(0, Math.min(255, sharpened));
                }
            }
        }
    }

    function applyDetailEnhancement(data, width, height, strength) {
        // Subtle contrast enhancement
        const factor = 1 + (strength * 0.3);
        const midpoint = 128;
        
        for (let i = 0; i < data.length; i += 4) {
            for (let c = 0; c < 3; c++) {
                const value = data[i + c];
                const enhanced = midpoint + (value - midpoint) * factor;
                data[i + c] = Math.max(0, Math.min(255, enhanced));
            }
        }
    }

    function displayOriginal() {
        if (!originalImage) return;
        
        const ctx = previewCanvas.getContext('2d');
        previewCanvas.width = originalImage.width;
        previewCanvas.height = originalImage.height;
        ctx.drawImage(originalImage, 0, 0);
    }

    function displayEnhanced() {
        if (!enhancedCanvas) return;
        
        const ctx = previewCanvas.getContext('2d');
        previewCanvas.width = enhancedCanvas.width;
        previewCanvas.height = enhancedCanvas.height;
        ctx.drawImage(enhancedCanvas, 0, 0);
    }

    function exportImage() {
        if (!enhancedCanvas) {
            alert('No image to export');
            return;
        }

        showProcessing('Exporting...');

        setTimeout(function() {
            try {
                // Convert to blob and download
                enhancedCanvas.toBlob(function(blob) {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    
                    // Generate filename
                    const baseName = currentFileName.replace(/\.[^.]+$/, '');
                    a.download = baseName + '_upscaled_' + settings.scale + 'x.png';
                    
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    
                    URL.revokeObjectURL(url);
                    hideProcessing();
                }, 'image/png', 0.95);
            } catch (err) {
                hideProcessing();
                alert('Export failed: ' + err.message);
            }
        }, 50);
    }

    function goBack() {
        // Reset state
        originalImage = null;
        enhancedCanvas = null;
        currentFileName = '';
        fileInput.value = '';
        
        // Reset view toggle
        showEnhanced.classList.add('active');
        showOriginal.classList.remove('active');
        
        // Switch screens
        editorScreen.classList.remove('active');
        uploadScreen.classList.remove('hidden');
    }

    function showProcessing(text) {
        progressText.textContent = text || 'Processing...';
        processingOverlay.classList.add('active');
    }

    function hideProcessing() {
        processingOverlay.classList.remove('active');
    }

    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
