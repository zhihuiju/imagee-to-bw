// 获取DOM元素
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');
const originalImageContainer = document.getElementById('original-image');
const bwImageContainer = document.getElementById('bw-image');
const convertBtn = document.getElementById('convert-btn');
const downloadBtn = document.getElementById('download-btn');

// 全局变量
let uploadedImage = null;
let convertedImage = null;
let uploadedFiles = [];
let batchResults = [];

// 初始化事件监听
function initEventListeners() {
    // 点击上传区域触发文件选择
    uploadArea.addEventListener('click', () => fileInput.click());
    
    // 文件选择事件
    fileInput.addEventListener('change', handleFileSelect);
    
    // 拖拽上传事件
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    
    // 转换按钮点击事件
    convertBtn.addEventListener('click', convertToBlackWhite);
    
    // 下载按钮点击事件
    downloadBtn.addEventListener('click', downloadImage);
    
    // 参数滑块事件监听
    const brightnessSlider = document.getElementById('brightness');
    const contrastSlider = document.getElementById('contrast');
    const sharpnessSlider = document.getElementById('sharpness');
    const smoothnessSlider = document.getElementById('smoothness');
    const rotationSlider = document.getElementById('rotation');
    const outputFormatSelect = document.getElementById('output-format');
    
    const brightnessValue = document.getElementById('brightness-value');
    const contrastValue = document.getElementById('contrast-value');
    const sharpnessValue = document.getElementById('sharpness-value');
    const smoothnessValue = document.getElementById('smoothness-value');
    const rotationValue = document.getElementById('rotation-value');
    
    // 更新显示值的函数
    const updateValue = (slider, valueDisplay) => {
        valueDisplay.textContent = slider.value;
    };
    
    // 添加滑块事件
    brightnessSlider.addEventListener('input', () => updateValue(brightnessSlider, brightnessValue));
    contrastSlider.addEventListener('input', () => updateValue(contrastSlider, contrastValue));
    sharpnessSlider.addEventListener('input', () => updateValue(sharpnessSlider, sharpnessValue));
    smoothnessSlider.addEventListener('input', () => updateValue(smoothnessSlider, smoothnessValue));
    rotationSlider.addEventListener('input', () => updateValue(rotationSlider, rotationValue));
    
    // 批量上传相关元素
    const batchUploadArea = document.querySelector('.batch-upload-area');
    const batchFileInput = document.getElementById('batch-file-input');
    const batchConvertBtn = document.getElementById('batch-convert-btn');
    
    // 批量上传事件监听
    batchUploadArea.addEventListener('click', () => batchFileInput.click());
    batchFileInput.addEventListener('change', handleBatchFileSelect);
    
    // 批量上传拖拽事件
    batchUploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        batchUploadArea.classList.add('dragover');
    });
    
    batchUploadArea.addEventListener('dragleave', (e) => {
        e.preventDefault();
        batchUploadArea.classList.remove('dragover');
    });
    
    batchUploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        batchUploadArea.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleBatchFiles(files);
        }
    });
    
    // 批量转换按钮点击事件
    batchConvertBtn.addEventListener('click', processBatchImages);
}

// 处理文件选择
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        processImage(file);
    }
}

// 处理拖拽事件 - 拖拽进入
function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('dragover');
}

// 处理拖拽事件 - 拖拽离开
function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
}

// 处理拖拽事件 - 放置文件
function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const file = e.dataTransfer.files[0];
    if (file) {
        processImage(file);
    }
}

// 处理批量文件选择
function handleBatchFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        handleBatchFiles(files);
    }
}

// 处理批量文件
function handleBatchFiles(files) {
    // 过滤出图片文件
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length === 0) {
        alert('请选择图片文件！');
        return;
    }
    
    // 保存选中的文件
    uploadedFiles = imageFiles;
    
    // 更新批量上传区域的显示
    const batchUploadContent = document.querySelector('.batch-upload-content');
    batchUploadContent.innerHTML = `
        <div class="upload-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
        </div>
        <p>已选择 ${imageFiles.length} 张图片</p>
        <div class="selected-files">
            ${imageFiles.map(file => `<span class="file-item">${file.name}</span>`).join('')}
        </div>
        <input type="file" id="batch-file-input" accept="image/*" multiple style="display: none;">
    `;
    
    // 启用批量转换按钮
    document.getElementById('batch-convert-btn').disabled = false;
}

// 处理图片
function processImage(file) {
    // 检查文件类型
    if (!file.type.startsWith('image/')) {
        alert('请选择图片文件！');
        return;
    }
    
    const reader = new FileReader();
    
    reader.onload = (e) => {
        const image = new Image();
        // 设置crossOrigin属性，避免跨域问题
        image.crossOrigin = 'anonymous';
        
        image.onload = () => {
            uploadedImage = image;
            displayOriginalImage(image);
            
            // 重置黑白图片区域
            bwImageContainer.innerHTML = '<p>转换后的黑白图片将显示在这里</p>';
            
            // 启用转换按钮
            convertBtn.disabled = false;
            downloadBtn.disabled = true;
            
            // 打印图片尺寸信息用于调试
            console.log('图片加载完成:', {
                naturalWidth: image.naturalWidth,
                naturalHeight: image.naturalHeight,
                width: image.width,
                height: image.height
            });
        };
        
        image.onerror = () => {
            alert('图片加载失败，请重试！');
        };
        
        image.src = e.target.result;
    };
    
    reader.onerror = () => {
        alert('文件读取失败，请重试！');
    };
    
    reader.readAsDataURL(file);
}

// 显示原始图片
function displayOriginalImage(image) {
    originalImageContainer.innerHTML = '';
    // 移除可能影响图片显示的样式
    image.style.removeProperty('width');
    image.style.removeProperty('height');
    // 只设置最大尺寸限制，保持图片原始比例
    image.style.maxWidth = '100%';
    image.style.maxHeight = '100%';
    image.style.objectFit = 'contain'; // 确保图片完整显示
    originalImageContainer.appendChild(image);
}

// 将图片转换为黑白
function convertToBlackWhite() {
    if (!uploadedImage) return;
    
    // 获取原始文件对象
    const file = fileInput.files[0];
    if (!file) {
        alert('请重新选择图片！');
        return;
    }
    
    // 添加加载状态
    convertBtn.innerHTML = '转换中...';
    convertBtn.disabled = true;
    
    // 在黑白图片区域显示加载提示
    bwImageContainer.innerHTML = '<div class="loading-container"><div class="loading-spinner"></div><div class="loading-text">处理中，请稍候...</div></div>';
    
    // 获取参数值
    const brightness = document.getElementById('brightness').value;
    const contrast = document.getElementById('contrast').value;
    const sharpness = document.getElementById('sharpness').value;
    const smoothness = document.getElementById('smoothness').value;
    const rotation = document.getElementById('rotation').value;
    const outputFormat = document.getElementById('output-format').value;
    
    // 创建FormData对象
    const formData = new FormData();
    formData.append('image', file);
    formData.append('grayscale', 'true');
    formData.append('output_format', outputFormat);
    formData.append('brightness', brightness);
    formData.append('contrast', contrast);
    formData.append('sharpness', sharpness);
    formData.append('smoothness', smoothness);
    formData.append('rotation', rotation);
    
    // 发送请求到后端API
    fetch('http://localhost:5000/api/process_with_params', {
        method: 'POST',
        body: formData
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('网络请求失败');
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            // 保存转换后的图片URL
            convertedImage = data.processed_image;
            
            // 显示黑白图片
            const img = new Image();
            img.onload = () => {
                displayBWImage(img);
            };
            img.onerror = () => {
                alert('图片加载失败，请重试！');
            };
            img.src = 'http://localhost:5000' + data.processed_image;
            
            // 恢复转换按钮状态
            convertBtn.innerHTML = '转换为黑白';
            
            // 启用下载按钮并添加动画效果
            downloadBtn.disabled = false;
            downloadBtn.classList.add('pulse-animation');
            setTimeout(() => {
                downloadBtn.classList.remove('pulse-animation');
            }, 1000);
        } else {
            throw new Error(data.error || '处理失败');
        }
    })
    .catch(error => {
        console.error('转换失败:', error);
        alert('转换失败，请重试！\n' + error.message);
        
        // 恢复转换按钮状态
        convertBtn.innerHTML = '转换为黑白';
    });
}

// 显示黑白图片
function displayBWImage(imageElement) {
    bwImageContainer.innerHTML = '';
    
    // 设置显示样式，确保完整显示
    imageElement.style.maxWidth = '100%';
    imageElement.style.maxHeight = '100%';
    imageElement.style.display = 'block';
    imageElement.style.margin = '0 auto';
    imageElement.style.objectFit = 'contain';
    
    bwImageContainer.appendChild(imageElement);
}

// 下载图片
function downloadImage() {
    if (!convertedImage) return;
    
    // 获取当前选择的输出格式
    const outputFormat = document.getElementById('output-format').value;
    
    // 创建下载链接
    const link = document.createElement('a');
    link.href = 'http://localhost:5000' + convertedImage;
    link.download = `black-white-image.${outputFormat}`;
    
    // 触发下载
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 批量处理图片
function processBatchImages() {
    if (uploadedFiles.length === 0) return;
    
    // 添加加载状态
    const batchConvertBtn = document.getElementById('batch-convert-btn');
    batchConvertBtn.innerHTML = '处理中...';
    batchConvertBtn.disabled = true;
    
    // 获取参数值
    const brightness = document.getElementById('brightness').value;
    const contrast = document.getElementById('contrast').value;
    const sharpness = document.getElementById('sharpness').value;
    const smoothness = document.getElementById('smoothness').value;
    const rotation = document.getElementById('rotation').value;
    const outputFormat = document.getElementById('output-format').value;
    
    // 创建FormData对象
    const formData = new FormData();
    
    // 添加所有图片文件
    uploadedFiles.forEach(file => {
        formData.append('images', file);
    });
    
    // 添加处理参数
    formData.append('grayscale', 'true');
    formData.append('output_format', outputFormat);
    formData.append('brightness', brightness);
    formData.append('contrast', contrast);
    formData.append('sharpness', sharpness);
    formData.append('smoothness', smoothness);
    formData.append('rotation', rotation);
    
    // 发送请求到后端API
    fetch('http://localhost:5000/api/process_batch', {
        method: 'POST',
        body: formData
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('网络请求失败');
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            batchResults = data.results;
            displayBatchResults();
        } else {
            throw new Error(data.error || '批量处理失败');
        }
    })
    .catch(error => {
        console.error('批量处理失败:', error);
        alert('批量处理失败，请重试！\n' + error.message);
    })
    .finally(() => {
        // 恢复按钮状态
        batchConvertBtn.innerHTML = '批量转换';
        batchConvertBtn.disabled = false;
    });
}

// 显示批量处理结果
function displayBatchResults() {
    const resultsSection = document.getElementById('batch-results-section');
    const resultsContainer = document.getElementById('batch-results-container');
    
    // 清空结果容器
    resultsContainer.innerHTML = '';
    
    // 创建结果卡片
    batchResults.forEach((result, index) => {
        const resultCard = document.createElement('div');
        resultCard.className = 'batch-result-card';
        
        if (result.status === 'success') {
            resultCard.innerHTML = `
                <div class="result-header">
                    <h4>${result.original_filename}</h4>
                    <span class="status-success">成功</span>
                </div>
                <div class="result-preview">
                    <img src="http://localhost:5000${result.processed_image}" alt="处理结果" />
                </div>
                <div class="result-actions">
                    <button class="btn btn-secondary" onclick="downloadBatchImage(${index})">下载</button>
                </div>
            `;
        } else {
            resultCard.innerHTML = `
                <div class="result-header">
                    <h4>${result.original_filename}</h4>
                    <span class="status-error">失败</span>
                </div>
                <div class="result-error">
                    <p>${result.message}</p>
                </div>
            `;
        }
        
        resultsContainer.appendChild(resultCard);
    });
    
    // 显示结果区域
    resultsSection.style.display = 'block';
}

// 下载批量处理的图片
function downloadBatchImage(index) {
    if (index < 0 || index >= batchResults.length) return;
    
    const result = batchResults[index];
    if (result.status !== 'success') return;
    
    // 获取当前选择的输出格式
    const outputFormat = document.getElementById('output-format').value;
    
    // 创建下载链接
    const link = document.createElement('a');
    link.href = 'http://localhost:5000' + result.processed_image;
    
    // 从原始文件名提取基本名称
    const baseName = result.original_filename.replace(/\.[^/.]+$/, "");
    link.download = `${baseName}_bw.${outputFormat}`;
    
    // 触发下载
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 初始化应用
function initApp() {
    initEventListeners();
    console.log('图片转黑白工具已初始化');
}

// 页面加载完成后初始化
window.addEventListener('DOMContentLoaded', initApp);