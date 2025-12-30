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
    
    // 确保图片已经完全加载
    if (!uploadedImage.complete || uploadedImage.naturalWidth === 0) {
        alert('图片尚未完全加载，请稍后再试！');
        return;
    }
    
    // 添加加载状态
    convertBtn.innerHTML = '转换中...';
    convertBtn.disabled = true;
    
    // 在黑白图片区域显示加载提示
    bwImageContainer.innerHTML = '<div class="loading-container"><div class="loading-spinner"></div><div class="loading-text">处理中，请稍候...</div></div>';
    
    // 创建Canvas元素
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // 获取原始图片的实际尺寸
    const imgWidth = uploadedImage.naturalWidth;
    const imgHeight = uploadedImage.naturalHeight;
    
    // 打印Canvas尺寸信息用于调试
    console.log('创建Canvas:', { width: imgWidth, height: imgHeight });
    
    // 设置Canvas尺寸为图片的实际尺寸
    canvas.width = imgWidth;
    canvas.height = imgHeight;
    
    // 确保Canvas样式不会影响其实际尺寸
    canvas.style.width = '';
    canvas.style.height = '';
    
    // 清除Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 重置变换矩阵
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    
    // 绘制原始图片（确保完整绘制）
    try {
        ctx.drawImage(uploadedImage, 0, 0, imgWidth, imgHeight);
        console.log('图片绘制完成');
    } catch (error) {
        console.error('图片绘制失败:', error);
        alert('图片转换失败，请重试！');
        return;
    }
    
    // 获取像素数据
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // 转换为黑白
    for (let i = 0; i < data.length; i += 4) {
        // 计算灰度值 (常用公式: 0.299*R + 0.587*G + 0.114*B)
        const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        
        // 设置RGB为灰度值
        data[i] = gray;     // 红色通道
        data[i + 1] = gray; // 绿色通道
        data[i + 2] = gray; // 蓝色通道
        // alpha通道保持不变
    }
    
    // 将处理后的像素数据绘制回Canvas
    ctx.putImageData(imageData, 0, 0);
    
    // 显示黑白图片
    displayBWImage(canvas);
    
    // 保存转换后的图片
    convertedImage = canvas.toDataURL('image/png');
    
    // 恢复转换按钮状态
    convertBtn.innerHTML = '转换为黑白';
    
    // 启用下载按钮并添加动画效果
    downloadBtn.disabled = false;
    downloadBtn.classList.add('pulse-animation');
    setTimeout(() => {
        downloadBtn.classList.remove('pulse-animation');
    }, 1000);
}

// 显示黑白图片
function displayBWImage(canvas) {
    bwImageContainer.innerHTML = '';
    
    // 设置Canvas显示样式，确保完整显示
    canvas.style.maxWidth = '100%';
    canvas.style.maxHeight = '100%';
    canvas.style.display = 'block';
    canvas.style.margin = '0 auto';
    canvas.style.objectFit = 'contain';
    
    bwImageContainer.appendChild(canvas);
    
    // 打印最终Canvas显示信息用于调试
    console.log('Canvas显示尺寸:', {
        width: canvas.style.width,
        height: canvas.style.height,
        maxWidth: canvas.style.maxWidth,
        maxHeight: canvas.style.maxHeight
    });
}

// 下载图片
function downloadImage() {
    if (!convertedImage) return;
    
    // 创建下载链接
    const link = document.createElement('a');
    link.href = convertedImage;
    link.download = 'black-white-image.png';
    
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