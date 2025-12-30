#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
图片转黑白工具后端服务
"""

import os
import io
import base64
import logging
from datetime import datetime
from PIL import Image, ImageOps, ImageEnhance
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('image_processing.log', encoding='utf-8'),
        logging.StreamHandler()
    ]
)

logger = logging.getLogger(__name__)

# 初始化Flask应用
app = Flask(__name__)
CORS(app)  # 允许跨域请求

# 配置文件上传路径
UPLOAD_FOLDER = 'uploads'
PROCESSED_FOLDER = 'processed'

# 创建必要的目录
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(PROCESSED_FOLDER, exist_ok=True)

@app.route('/')
def index():
    """根路径"""
    return "图片转黑白工具后端服务运行中"

@app.route('/api/convert', methods=['POST'])
def convert_to_bw():
    """将图片转换为黑白"""
    try:
        logger.info(f"收到图片转换请求，客户端IP: {request.remote_addr}")
        
        # 获取图片数据
        if 'image' not in request.files:
            logger.warning("请求中没有找到图片文件")
            return jsonify({'error': '没有找到图片文件'}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            logger.warning("没有选择图片")
            return jsonify({'error': '没有选择图片'}), 400
        
        logger.info(f"开始处理图片: {file.filename}")
        
        # 打开图片
        image = Image.open(file)
        
        # 转换为黑白
        bw_image = ImageOps.grayscale(image)
        
        # 保存处理后的图片
        processed_filename = f"bw_{os.path.basename(file.filename)}"
        processed_path = os.path.join(PROCESSED_FOLDER, processed_filename)
        bw_image.save(processed_path)
        
        logger.info(f"图片处理完成，保存为: {processed_filename}")
        
        # 返回处理后的图片URL
        return jsonify({
            'success': True,
            'processed_image': f'/api/processed/{processed_filename}'
        })
        
    except FileNotFoundError as e:
        logger.error(f"文件未找到错误: {str(e)}")
        return jsonify({'error': '文件未找到'}), 404
    except IOError as e:
        logger.error(f"IO错误: {str(e)}")
        return jsonify({'error': '图片处理失败，文件可能损坏或格式不支持'}), 400
    except Exception as e:
        logger.error(f"图片转换错误: {str(e)}")
        return jsonify({'error': '服务器内部错误，请稍后重试'}), 500

@app.route('/api/processed/<filename>')
def get_processed_image(filename):
    """获取处理后的图片"""
    return send_from_directory(PROCESSED_FOLDER, filename)

@app.route('/api/process_batch', methods=['POST'])
def process_batch():
    """批量处理图片"""
    try:
        logger.info(f"收到批量图片处理请求，客户端IP: {request.remote_addr}")
        
        if 'images' not in request.files:
            logger.warning("批量请求中没有找到图片文件")
            return jsonify({'error': '没有找到图片文件'}), 400
        
        files = request.files.getlist('images')
        logger.info(f"收到 {len(files)} 张图片用于批量处理")
        
        # 获取处理参数
        try:
            brightness = int(request.form.get('brightness', 0))
            contrast = int(request.form.get('contrast', 100))
            sharpness = int(request.form.get('sharpness', 100))
            smoothness = int(request.form.get('smoothness', 0))
            compression = int(request.form.get('compression', 0))  # 0-100，0表示不压缩
            max_width = int(request.form.get('max_width', 0))  # 0表示保持原始宽度
            max_height = int(request.form.get('max_height', 0))  # 0表示保持原始高度
            rotation = int(request.form.get('rotation', 0))  # 旋转角度，0-359
            crop_x = int(request.form.get('crop_x', 0))  # 裁剪起始X坐标
            crop_y = int(request.form.get('crop_y', 0))  # 裁剪起始Y坐标
            crop_width = int(request.form.get('crop_width', 0))  # 裁剪宽度，0表示不裁剪
            crop_height = int(request.form.get('crop_height', 0))  # 裁剪高度，0表示不裁剪
        except ValueError:
            logger.warning("参数格式错误，使用默认值")
            brightness = 0
            contrast = 100
            sharpness = 100
            smoothness = 0
            compression = 0
            max_width = 0
            max_height = 0
            rotation = 0
            crop_x = 0
            crop_y = 0
            crop_width = 0
            crop_height = 0
        
        grayscale = request.form.get('grayscale', 'true').lower() == 'true'
        output_format = request.form.get('output_format', 'png').lower()
        
        # 验证输出格式
        valid_formats = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp']
        if output_format not in valid_formats:
            output_format = 'png'
        
        results = []
        processed_count = 0
        
        for file in files:
            if file.filename == '':
                continue
            
            try:
                logger.info(f"开始处理批量图片中的: {file.filename}, 参数: 亮度={brightness}, 对比度={contrast}, 锐度={sharpness}, 平滑度={smoothness}, 旋转角度={rotation}, 灰度={grayscale}, 输出格式={output_format}")
                
                # 打开图片
                image = Image.open(file)
                
                # 转换为黑白（如果需要）
                if grayscale:
                    processed_image = ImageOps.grayscale(image)
                else:
                    processed_image = image.copy()
                
                # 应用图片旋转（如果需要）
                if rotation != 0:
                    # 使用expand=True确保旋转后的图片完整显示
                    processed_image = processed_image.rotate(rotation, expand=True)
                    logger.info(f"图片旋转: {rotation}度")
                
                # 应用亮度调整
                if brightness != 0:
                    enhancer = ImageEnhance.Brightness(processed_image)
                    processed_image = enhancer.enhance(1 + brightness / 100)
                    logger.info(f"应用亮度调整: {brightness}")
                
                # 应用对比度调整
                if contrast != 100:
                    enhancer = ImageEnhance.Contrast(processed_image)
                    processed_image = enhancer.enhance(contrast / 100)
                    logger.info(f"应用对比度调整: {contrast}")
                
                # 应用锐化调整
                if sharpness != 100:
                    enhancer = ImageEnhance.Sharpness(processed_image)
                    processed_image = enhancer.enhance(sharpness / 100)
                    logger.info(f"应用锐度调整: {sharpness}")
                
                # 应用平滑调整
                if smoothness > 0:
                    # 使用ImageFilter.GaussianBlur实现平滑效果
                    from PIL import ImageFilter
                    processed_image = processed_image.filter(ImageFilter.GaussianBlur(radius=smoothness / 20))
                    logger.info(f"应用平滑调整: {smoothness}")
                
                # 应用图片裁剪（如果需要）
                if crop_width > 0 and crop_height > 0:
                    width, height = processed_image.size
                    # 验证裁剪区域有效性
                    crop_x = max(0, min(crop_x, width))
                    crop_y = max(0, min(crop_y, height))
                    crop_width = min(crop_width, width - crop_x)
                    crop_height = min(crop_height, height - crop_y)
                    
                    if crop_width > 0 and crop_height > 0:
                        processed_image = processed_image.crop((crop_x, crop_y, crop_x + crop_width, crop_y + crop_height))
                        logger.info(f"图片裁剪: 位置({crop_x},{crop_y}), 尺寸({crop_width}x{crop_height})")
                
                # 应用图片尺寸压缩（如果需要）
                if max_width > 0 or max_height > 0:
                    width, height = processed_image.size
                    if max_width > 0 and width > max_width:
                        # 按宽度比例缩放
                        ratio = max_width / width
                        new_height = int(height * ratio)
                        processed_image = processed_image.resize((max_width, new_height), Image.LANCZOS)
                        logger.info(f"图片宽度压缩为: {max_width}px，高度: {new_height}px")
                    
                    width, height = processed_image.size
                    if max_height > 0 and height > max_height:
                        # 按高度比例缩放
                        ratio = max_height / height
                        new_width = int(width * ratio)
                        processed_image = processed_image.resize((new_width, max_height), Image.LANCZOS)
                        logger.info(f"图片高度压缩为: {max_height}px，宽度: {new_width}px")
                
                # 根据输出格式调整图片
                if output_format in ['jpg', 'jpeg']:
                    # JPEG不支持透明通道，需要转换为RGB
                    if processed_image.mode in ('RGBA', 'LA'):
                        processed_image = processed_image.convert('RGB')
                        logger.info("将图片转换为RGB模式以支持JPEG格式")
                
                # 保存处理后的图片
                # 生成新文件名，包含输出格式
                base_name = os.path.splitext(os.path.basename(file.filename))[0]
                processed_filename = f"processed_{base_name}.{output_format}"
                processed_path = os.path.join(PROCESSED_FOLDER, processed_filename)
                
                # 保存图片，根据格式设置参数
                save_params = {}
                if output_format in ['jpg', 'jpeg']:
                    # 根据compression参数调整质量（0-100，0表示不压缩即最高质量）
                    quality = 90
                    if compression > 0:
                        quality = 100 - compression  # 压缩率越高，质量越低
                        # 确保质量在10-90之间
                        quality = max(10, min(90, quality))
                    save_params['quality'] = quality
                elif output_format == 'png':
                    save_params['optimize'] = True
                    if compression > 0:
                        # PNG压缩级别1-9，compression参数0-100映射到1-9
                        png_compression = min(9, int(compression / 11) + 1)
                        save_params['compress_level'] = png_compression
                
                processed_image.save(processed_path, **save_params)
                
                if compression > 0:
                    logger.info(f"图片压缩完成，压缩率: {compression}%")
                
                results.append({
                    'original_filename': file.filename,
                    'processed_image': f'/api/processed/{processed_filename}',
                    'status': 'success'
                })
                processed_count += 1
                
                logger.info(f"批量图片处理完成: {file.filename}")
            except Exception as e:
                logger.error(f"批量处理图片 {file.filename} 失败: {str(e)}")
                results.append({
                    'original_filename': file.filename,
                    'status': 'error',
                    'message': str(e)
                })
        
        logger.info(f"批量处理完成，成功处理 {processed_count} 张图片")
        
        return jsonify({
            'success': True,
            'total_images': len(files),
            'processed_count': processed_count,
            'results': results
        })
        
    except Exception as e:
        logger.error(f"批量处理请求错误: {str(e)}")
        return jsonify({'error': '服务器内部错误，请稍后重试'}), 500

@app.route('/api/process_with_params', methods=['POST'])
def process_with_params():
    """带参数的图片处理"""
    try:
        logger.info(f"收到带参数的图片处理请求，客户端IP: {request.remote_addr}")
        
        if 'image' not in request.files:
            logger.warning("带参数请求中没有找到图片文件")
            return jsonify({'error': '没有找到图片文件'}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            logger.warning("没有选择图片")
            return jsonify({'error': '没有选择图片'}), 400
        
        # 获取处理参数
        try:
            brightness = int(request.form.get('brightness', 0))
            contrast = int(request.form.get('contrast', 100))
            sharpness = int(request.form.get('sharpness', 100))
            smoothness = int(request.form.get('smoothness', 0))
            compression = int(request.form.get('compression', 0))  # 0-100，0表示不压缩
            max_width = int(request.form.get('max_width', 0))  # 0表示保持原始宽度
            max_height = int(request.form.get('max_height', 0))  # 0表示保持原始高度
            rotation = int(request.form.get('rotation', 0))  # 旋转角度，0-359
            crop_x = int(request.form.get('crop_x', 0))  # 裁剪起始X坐标
            crop_y = int(request.form.get('crop_y', 0))  # 裁剪起始Y坐标
            crop_width = int(request.form.get('crop_width', 0))  # 裁剪宽度，0表示不裁剪
            crop_height = int(request.form.get('crop_height', 0))  # 裁剪高度，0表示不裁剪
        except ValueError:
            logger.warning("参数格式错误，使用默认值")
            brightness = 0
            contrast = 100
            sharpness = 100
            smoothness = 0
            compression = 0
            max_width = 0
            max_height = 0
            rotation = 0
            crop_x = 0
            crop_y = 0
            crop_width = 0
            crop_height = 0
        
        grayscale = request.form.get('grayscale', 'true').lower() == 'true'
        output_format = request.form.get('output_format', 'png').lower()
        
        # 验证输出格式
        valid_formats = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp']
        if output_format not in valid_formats:
            output_format = 'png'
        
        logger.info(f"开始处理带参数的图片: {file.filename}, 参数: 亮度={brightness}, 对比度={contrast}, 锐度={sharpness}, 平滑度={smoothness}, 旋转角度={rotation}, 裁剪(X,Y,W,H)=({crop_x},{crop_y},{crop_width},{crop_height}), 压缩率={compression}, 最大宽度={max_width}, 最大高度={max_height}, 灰度={grayscale}, 输出格式={output_format}")
        
        # 打开图片
        image = Image.open(file)
        
        # 转换为黑白（如果需要）
        if grayscale:
            processed_image = ImageOps.grayscale(image)
        else:
            processed_image = image.copy()
        
        # 应用图片旋转（如果需要）
        if rotation != 0:
            # 使用expand=True确保旋转后的图片完整显示
            processed_image = processed_image.rotate(rotation, expand=True)
            logger.info(f"图片旋转: {rotation}度")
        
        # 应用亮度调整
        if brightness != 0:
            enhancer = ImageEnhance.Brightness(processed_image)
            processed_image = enhancer.enhance(1 + brightness / 100)
            logger.info(f"应用亮度调整: {brightness}")
        
        # 应用对比度调整
        if contrast != 100:
            enhancer = ImageEnhance.Contrast(processed_image)
            processed_image = enhancer.enhance(contrast / 100)
            logger.info(f"应用对比度调整: {contrast}")
        
        # 应用锐化调整
        if sharpness != 100:
            enhancer = ImageEnhance.Sharpness(processed_image)
            processed_image = enhancer.enhance(sharpness / 100)
            logger.info(f"应用锐度调整: {sharpness}")
        
        # 应用平滑调整
        if smoothness > 0:
            # 使用ImageFilter.GaussianBlur实现平滑效果
            from PIL import ImageFilter
            processed_image = processed_image.filter(ImageFilter.GaussianBlur(radius=smoothness / 20))
            logger.info(f"应用平滑调整: {smoothness}")
        
        # 应用图片裁剪（如果需要）
        if crop_width > 0 and crop_height > 0:
            width, height = processed_image.size
            # 验证裁剪区域有效性
            crop_x = max(0, min(crop_x, width))
            crop_y = max(0, min(crop_y, height))
            crop_width = min(crop_width, width - crop_x)
            crop_height = min(crop_height, height - crop_y)
            
            if crop_width > 0 and crop_height > 0:
                processed_image = processed_image.crop((crop_x, crop_y, crop_x + crop_width, crop_y + crop_height))
                logger.info(f"图片裁剪: 位置({crop_x},{crop_y}), 尺寸({crop_width}x{crop_height})")
        
        # 应用图片尺寸压缩（如果需要）
        if max_width > 0 or max_height > 0:
            width, height = processed_image.size
            if max_width > 0 and width > max_width:
                # 按宽度比例缩放
                ratio = max_width / width
                new_height = int(height * ratio)
                processed_image = processed_image.resize((max_width, new_height), Image.LANCZOS)
                logger.info(f"图片宽度压缩为: {max_width}px，高度: {new_height}px")
            
            width, height = processed_image.size
            if max_height > 0 and height > max_height:
                # 按高度比例缩放
                ratio = max_height / height
                new_width = int(width * ratio)
                processed_image = processed_image.resize((new_width, max_height), Image.LANCZOS)
                logger.info(f"图片高度压缩为: {max_height}px，宽度: {new_width}px")
        
        # 根据输出格式调整图片
        if output_format in ['jpg', 'jpeg']:
            # JPEG不支持透明通道，需要转换为RGB
            if processed_image.mode in ('RGBA', 'LA'):
                processed_image = processed_image.convert('RGB')
                logger.info("将图片转换为RGB模式以支持JPEG格式")
        
        # 保存处理后的图片
        # 生成新文件名，包含输出格式
        base_name = os.path.splitext(os.path.basename(file.filename))[0]
        processed_filename = f"processed_{base_name}.{output_format}"
        processed_path = os.path.join(PROCESSED_FOLDER, processed_filename)
        
        # 保存图片，根据格式设置参数
        save_params = {}
        if output_format in ['jpg', 'jpeg']:
            # 根据compression参数调整质量（0-100，0表示不压缩即最高质量）
            quality = 90
            if compression > 0:
                quality = 100 - compression  # 压缩率越高，质量越低
                # 确保质量在10-90之间
                quality = max(10, min(90, quality))
            save_params['quality'] = quality
        elif output_format == 'png':
            save_params['optimize'] = True
            if compression > 0:
                # PNG压缩级别1-9，compression参数0-100映射到1-9
                png_compression = min(9, int(compression / 11) + 1)
                save_params['compress_level'] = png_compression
        
        processed_image.save(processed_path, **save_params)
        
        if compression > 0:
            logger.info(f"图片压缩完成，压缩率: {compression}%")
        
        logger.info(f"带参数的图片处理完成，保存为: {processed_filename}")
        
        # 返回处理后的图片URL
        return jsonify({
            'success': True,
            'processed_image': f'/api/processed/{processed_filename}'
        })
        
    except FileNotFoundError as e:
        logger.error(f"文件未找到错误: {str(e)}")
        return jsonify({'error': '文件未找到'}), 404
    except IOError as e:
        logger.error(f"IO错误: {str(e)}")
        return jsonify({'error': '图片处理失败，文件可能损坏或格式不支持'}), 400
    except Exception as e:
        logger.error(f"带参数的图片处理错误: {str(e)}")
        return jsonify({'error': '服务器内部错误，请稍后重试'}), 500

if __name__ == '__main__':
    # 启动服务器
    app.run(host='0.0.0.0', port=5000, debug=True)