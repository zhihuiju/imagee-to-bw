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
        image.onload = () => {
            uploadedImage = image;
            displayOriginalImage(image);
            
            // 重置黑白图片区域
            bwImageContainer.innerHTML = '<p>转换后的黑白图片将显示在这里</p>';
            
            // 启用转换按钮
            convertBtn.disabled = false;
            downloadBtn.disabled = true;
        };
        
        image.src = e.target.result;
    };
    
    reader.readAsDataURL(file);
}

// 显示原始图片
function displayOriginalImage(image) {
    originalImageContainer.innerHTML = '';
    image.style.maxWidth = '100%';
    image.style.maxHeight = '100%';
    originalImageContainer.appendChild(image);
}

// 将图片转换为黑白
function convertToBlackWhite() {
    if (!uploadedImage) return;
    
    // 创建Canvas元素
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // 获取原始图片的实际尺寸
    const imgWidth = uploadedImage.naturalWidth;
    const imgHeight = uploadedImage.naturalHeight;
    
    // 设置Canvas尺寸为图片的实际尺寸
    canvas.width = imgWidth;
    canvas.height = imgHeight;
    
    // 清除Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制原始图片（确保完整绘制）
    ctx.drawImage(uploadedImage, 0, 0, imgWidth, imgHeight);
    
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
    
    // 启用下载按钮
    downloadBtn.disabled = false;
}

// 显示黑白图片
function displayBWImage(canvas) {
    bwImageContainer.innerHTML = '';
    canvas.style.maxWidth = '100%';
    canvas.style.maxHeight = '100%';
    bwImageContainer.appendChild(canvas);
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