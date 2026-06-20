/**
 * 双图对比标记助手 - 主页逻辑
 * Canvas 2D 标注引擎 + 图片对比 + 导出
 */

const COLOR_MAP = {
  red:    '#DC2626',
  blue:   '#0369A1',
  green:  '#16A34A',
  yellow: '#EAB308'
};

Page({
  data: {
    title: '',
    leftImage: '',
    rightImage: '',
    selectedImage: '',

    // 工具状态
    activeTool: '',        // 'arrow' | 'circle' | 'text' | ''
    activeToolLabel: '',
    activeColor: 'red',
    currentColor: '#DC2626',

    // 文字标注
    showTextInput: false,
    textAnnotation: '',
    textTapPoint: null,

    // 标注数据（用于重绘和导出）
    annotations: []
  },

  /* ==================== 生命周期 ==================== */
  onReady() {
    this._initCanvas();
  },

  /* ==================== Canvas 初始化 ==================== */
  _initCanvas() {
    const query = wx.createSelectorQuery();
    query.select('#annotationCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getSystemInfoSync().pixelRatio;
        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);
        this._canvas = canvas;
        this._ctx = ctx;
        this._canvasWidth = res[0].width;
        this._canvasHeight = res[0].height;
      });
  },

  /* ==================== 标题输入 ==================== */
  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  /* ==================== 图片选择 ==================== */
  onSelectImage(e) {
    const side = e.currentTarget.dataset.side;
    const that = this;
    wx.chooseImage({
      count: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success(res) {
        const tempFilePath = res.tempFilePaths[0];
        if (side === 'left') {
          that.setData({ leftImage: tempFilePath, selectedImage: 'left' });
        } else {
          that.setData({ rightImage: tempFilePath, selectedImage: 'right' });
        }
      }
    });
  },

  /* ==================== 工具选择 ==================== */
  onSelectTool(e) {
    const tool = e.currentTarget.dataset.tool;
    const that = this;

    // 切换关闭
    if (this.data.activeTool === tool) {
      this._resetTool();
      return;
    }

    const labels = { arrow: '箭头标注', circle: '圆圈标注', text: '文字标注' };

    // 需要先初始化 canvas
    if (!this._canvas) {
      this._initCanvas();
    }

    // 延迟以确保 canvas 节点就绪
    const activate = () => {
      that.setData({
        activeTool: tool,
        activeToolLabel: labels[tool] || tool,
        showTextInput: false
      });

      // 重绘画布上的已有标注
      that._redrawCanvas();
    };

    if (!this._canvas) {
      setTimeout(activate, 300);
    } else {
      activate();
    }
  },

  onCloseTool() {
    this._resetTool();
  },

  _resetTool() {
    this.setData({
      activeTool: '',
      activeToolLabel: '',
      showTextInput: false,
      textAnnotation: '',
      textTapPoint: null
    });
  },

  /* ==================== 颜色选择 ==================== */
  onSelectColor(e) {
    const colorKey = e.currentTarget.dataset.color;
    this.setData({
      activeColor: colorKey,
      currentColor: COLOR_MAP[colorKey]
    });
  },

  /* ==================== Canvas 触摸事件 ==================== */
  onCanvasTouchStart(e) {
    if (!this.data.activeTool) return;
    const touch = e.touches[0];
    const x = touch.x;
    const y = touch.y;

    if (this.data.activeTool === 'text') {
      // 文字工具：记录点击位置，弹出输入框
      this.setData({
        showTextInput: true,
        textAnnotation: '',
        textTapPoint: { x, y }
      });
      return;
    }

    // 箭头 / 圆圈：记录起点
    this._drawStart = { x, y };
  },

  onCanvasTouchMove(e) {
    if (!this._drawStart || !this.data.activeTool) return;
    const touch = e.touches[0];
    const ctx = this._ctx;
    const w = this._canvasWidth;
    const h = this._canvasHeight;

    // 重绘所有已有标注
    this._redrawCanvas();

    // 绘制当前临时形状
    const x1 = this._drawStart.x;
    const y1 = this._drawStart.y;
    const x2 = touch.x;
    const y2 = touch.y;

    ctx.strokeStyle = this.data.currentColor;
    ctx.fillStyle = this.data.currentColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    if (this.data.activeTool === 'arrow') {
      this._drawArrow(ctx, x1, y1, x2, y2);
    } else if (this.data.activeTool === 'circle') {
      const radius = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
      ctx.beginPath();
      ctx.arc(x1, y1, radius, 0, 2 * Math.PI);
      ctx.stroke();
    }
  },

  onCanvasTouchEnd(e) {
    if (!this._drawStart || !this.data.activeTool) return;
    const touch = e.changedTouches[0];

    const annotation = {
      type: this.data.activeTool,
      color: this.data.currentColor,
      x1: this._drawStart.x,
      y1: this._drawStart.y,
      x2: touch.x,
      y2: touch.y
    };

    this._drawStart = null;

    const annotations = [...this.data.annotations, annotation];
    this.setData({ annotations });
    this._redrawCanvas();
  },

  /* ==================== 文字标注 ==================== */
  onTextAnnotationInput(e) {
    this.setData({ textAnnotation: e.detail.value });
  },

  onTextAnnotationConfirm() {
    const text = this.data.textAnnotation.trim();
    const point = this.data.textTapPoint;
    if (!text || !point) return;

    const annotation = {
      type: 'text',
      color: this.data.currentColor,
      x: point.x,
      y: point.y,
      text: text
    };

    const annotations = [...this.data.annotations, annotation];
    this.setData({
      annotations,
      showTextInput: false,
      textAnnotation: '',
      textTapPoint: null
    });
    this._redrawCanvas();
  },

  onCancelText() {
    this.setData({
      showTextInput: false,
      textAnnotation: '',
      textTapPoint: null
    });
  },

  /* ==================== 撤销 ==================== */
  onUndo() {
    const annotations = [...this.data.annotations];
    annotations.pop();
    this.setData({ annotations });
    this._redrawCanvas();
  },

  /* ==================== Canvas 绘制函数 ==================== */
  _redrawCanvas() {
    if (!this._ctx) return;
    const ctx = this._ctx;
    const w = this._canvasWidth;
    const h = this._canvasHeight;

    // 清空画布
    ctx.clearRect(0, 0, w, h);

    // 重绘所有标注
    const annotations = this.data.annotations;
    for (const ann of annotations) {
      ctx.strokeStyle = ann.color;
      ctx.fillStyle = ann.color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.font = '20px sans-serif';

      if (ann.type === 'arrow') {
        this._drawArrow(ctx, ann.x1, ann.y1, ann.x2, ann.y2);
      } else if (ann.type === 'circle') {
        const radius = Math.sqrt((ann.x2 - ann.x1) ** 2 + (ann.y2 - ann.y1) ** 2);
        ctx.beginPath();
        ctx.arc(ann.x1, ann.y1, radius, 0, 2 * Math.PI);
        ctx.stroke();
      } else if (ann.type === 'text') {
        ctx.fillText(ann.text, ann.x, ann.y);
      }
    }
  },

  _drawArrow(ctx, x1, y1, x2, y2) {
    const headLen = 12;
    const angle = Math.atan2(y2 - y1, x2 - x1);

    // 线体
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 箭头
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLen * Math.cos(angle - Math.PI / 6),
      y2 - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLen * Math.cos(angle + Math.PI / 6),
      y2 - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  },

  /* ==================== 导出 ==================== */
  onExport() {
    if (!this.data.leftImage && !this.data.rightImage) {
      wx.showToast({ title: '请先上传图片', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '生成中...' });

    // 在离屏 canvas 上合成最终导出图
    this._renderExportImage((filePath) => {
      wx.hideLoading();
      wx.showActionSheet({
        itemList: ['保存到相册', '发送给朋友'],
        success(res) {
          if (res.tapIndex === 0) {
            wx.saveImageToPhotosAlbum({
              filePath,
              success() {
                wx.showToast({ title: '已保存到相册', icon: 'success' });
              },
              fail() {
                wx.showToast({ title: '保存失败，请重试', icon: 'none' });
              }
            });
          }
        }
      });
    });
  },

  _renderExportImage(callback) {
    const that = this;
    const title = this.data.title || '双图对比';
    const canvasWidth = 750;
    const canvasHeight = 1050;

    // 使用离屏 canvas
    const query = wx.createSelectorQuery();
    query.select('#annotationCanvas')
      .fields({ node: true })
      .exec((res) => {
        if (!res[0]) {
          wx.showToast({ title: '导出失败', icon: 'none' });
          return;
        }

        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = 2; // 高清输出
        canvas.width = canvasWidth * dpr;
        canvas.height = canvasHeight * dpr;
        ctx.scale(dpr, dpr);

        // 白色背景
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // 绘制标题
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, canvasWidth / 2, 60);

        // 分割线
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(40, 85);
        ctx.lineTo(canvasWidth - 40, 85);
        ctx.stroke();

        // 计算图片区域
        const imgY = 105;
        const imgW = (canvasWidth - 60) / 2;
        const imgH = imgW * 0.75;

        // 绘制左右图片
        let loadedCount = 0;
        const totalImages = (this.data.leftImage ? 1 : 0) + (this.data.rightImage ? 1 : 0);
        if (totalImages === 0) {
          that._drawAnnotationsOnExport(ctx);
          that._finalizeExport(canvas, callback);
          return;
        }

        const drawImages = () => {
          loadedCount++;
          if (loadedCount >= totalImages) {
            that._drawAnnotationsOnExport(ctx);
            that._finalizeExport(canvas, callback);
          }
        };

        if (this.data.leftImage) {
          const img = canvas.createImage();
          img.onload = () => {
            ctx.drawImage(img, 20, imgY, imgW, imgH);
            // 标签
            ctx.fillStyle = '#64748B';
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('图片 A', 20 + imgW / 2, imgY + imgH + 25);
            drawImages();
          };
          img.src = this.data.leftImage;
        }

        if (this.data.rightImage) {
          const img = canvas.createImage();
          img.onload = () => {
            ctx.drawImage(img, 20 + imgW + 20, imgY, imgW, imgH);
            ctx.fillStyle = '#64748B';
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('图片 B', 20 + imgW + 20 + imgW / 2, imgY + imgH + 25);
            drawImages();
          };
          img.src = this.data.rightImage;
        }
      });
  },

  _drawAnnotationsOnExport(ctx) {
    // 在导出画布上重绘标注（位置需要缩放映射）
    const annotations = this.data.annotations;
    const canvasRatio = 750 / (this._canvasWidth || 375);

    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.font = '24px sans-serif';

    for (const ann of annotations) {
      ctx.strokeStyle = ann.color;
      ctx.fillStyle = ann.color;

      if (ann.type === 'arrow') {
        const x1 = ann.x1 * canvasRatio;
        const y1 = ann.y1 * canvasRatio + 105; // offset for header
        const x2 = ann.x2 * canvasRatio;
        const y2 = ann.y2 * canvasRatio + 105;
        this._drawArrow(ctx, x1, y1, x2, y2);
      } else if (ann.type === 'circle') {
        const x1 = ann.x1 * canvasRatio;
        const y1 = ann.y1 * canvasRatio + 105;
        const x2 = ann.x2 * canvasRatio;
        const y2 = ann.y2 * canvasRatio + 105;
        const radius = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        ctx.beginPath();
        ctx.arc(x1, y1, radius, 0, 2 * Math.PI);
        ctx.stroke();
      } else if (ann.type === 'text') {
        ctx.fillText(ann.text, ann.x * canvasRatio, ann.y * canvasRatio + 105);
      }
    }
  },

  _finalizeExport(canvas, callback) {
    wx.canvasToTempFilePath({
      canvas,
      fileType: 'png',
      quality: 1,
      success(res) {
        callback(res.tempFilePath);
      },
      fail() {
        wx.showToast({ title: '导出失败', icon: 'none' });
      }
    });
  }
});
