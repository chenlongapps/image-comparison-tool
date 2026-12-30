/**
 * 中文翻译文件
 *
 * 定义翻译接口类型和中文翻译文本
 * 作为默认语言，其他语言文件（如英文）需要实现相同的接口
 */

/**
 * 翻译接口定义
 *
 * 定义应用中所有需要翻译的文本键名
 * 确保所有语言文件都实现相同的接口，保证类型安全
 */
export interface Translations {
    // 通用 UI 文本
    imageCompare: string;
    clear: string;
    more: string;
    zoomIn: string;
    zoomOut: string;
    reset: string;
    /** 读数按钮：当前按面板适配 */
    zoomFit: string;
    /** 读数按钮：切到 1:1 实际像素 */
    zoomToActual: string;
    /** 读数按钮：回到适配比例 */
    zoomToFit: string;
    lockView: string;
    unlockView: string;
    swipeCompare: string;
    swipeNeedsTwo: string;
    swipePosition: string;

    // 开场状态（两侧都没有媒体时）
    openTitle: string;
    openBody: string;
    openChoose: string;
    openSample: string;
    openFormats: string;
    sampleLoaded: string;
    tooManyFiles: string;

    // 状态消息
    processing: string;
    dropOrClick: string;
    dropSecond: string;
    loadError: string;
    animationResourceError: string;
    animationDecodeError: string;
    playbackProgress: string;
    play: string;
    pause: string;
    mute: string;
    unmute: string;
    deleteMedia: string;

    // 语言切换
    language: string;
    switchTo: string;

    // 粘贴功能
    pasteSuccess: string;
    // 帮助系统
    help: string;
    viewOnGitHub: string;
    helpTitle: string;
    versionLabel: string;

    // 帮助 - 顶部示意
    helpDiagramCaption: string;

    // 帮助 - 放两张文件
    helpAddTitle: string;
    helpAddDrop: string;
    helpAddPaste: string;
    helpAddSample: string;

    // 帮助 - 一起看
    helpCompareTitle: string;
    helpCompareLead: string;
    helpSwipeDesc: string;
    helpLockName: string;
    helpLockDesc: string;
    helpResetDesc: string;

    // 帮助 - 交互手势
    helpGesturesTitle: string;
    dragToPan: string;
    dragToPanDesc: string;
    pinchToZoom: string;
    pinchToZoomDesc: string;
    scrollToZoom: string;
    scrollToZoomDesc: string;
    trackpadPan: string;
    trackpadPanDesc: string;

    // 帮助 - 键盘
    helpKeyboardTitle: string;
    helpKeyPan: string;
    helpKeySeek: string;
    helpKeyPlay: string;
    helpKeySpace: string;
    helpKeyClose: string;

    // 帮助 - 细节
    helpDetailsTitle: string;
    helpDetailZoom: string;
    helpDetailAnimation: string;
    helpDetailPrivacy: string;

    // 对话框按钮
    close: string;
    gotIt: string;

    // 清空确认
    cancel: string;
    clearConfirmTitle: string;
    clearConfirmBody: string;
}

/**
 * 中文翻译对象
 *
 * 包含应用所有界面的中文翻译文本
 * 作为默认语言，其他语言文件需要实现相同的键名
 */
export const zh: Translations = {
    // 通用 UI 文本
    imageCompare: '多媒体对比',
    clear: '清空',
    more: '更多操作',
    zoomIn: '放大',
    zoomOut: '缩小',
    reset: '重置',
    zoomFit: '适配',
    zoomToActual: '切换到 1:1 实际像素',
    zoomToFit: '回到适配比例',
    lockView: '锁定视图（同步移动）',
    unlockView: '解锁视图（独立移动）',

    swipeCompare: '滑动对比',
    swipeNeedsTwo: '添加两份媒体后可滑动对比',
    swipePosition: '对比分界线',

    // 开场状态（两侧都没有媒体时）
    openTitle: '两张图，放在一起看',
    openBody: '拖入两张图片、动图或视频并排显示；缩放、平移和播放保持同步。',
    openChoose: '选择文件',
    openSample: '用样本试试',
    openFormats: 'JPG · PNG · GIF · APNG · WebP · SVG · MP4 · WebM · MOV',
    sampleLoaded: '样本已载入，放大即可看出差异',
    tooManyFiles: '一次最多对比两份，已使用前两份',

    // 状态消息
    processing: '正在处理...',
    dropOrClick: '拖放或点击上传图片、动图或视频',
    dropSecond: '再放一张到这里，和 {side} 对比',
    loadError: '加载失败，请检查文件格式',
    animationResourceError: '浏览器资源不足，无法解码此动图；已保留原媒体',
    animationDecodeError: '动图解码失败，已保留原媒体',
    playbackProgress: '播放进度',
    play: '播放',
    pause: '暂停',
    mute: '静音',
    unmute: '取消静音',
    deleteMedia: '删除媒体',

    // 语言切换
    language: '中文',
    switchTo: 'EN',

    // 粘贴功能
    pasteSuccess: '内容已粘贴到 {side}',
    // 帮助系统
    help: '使用说明',
    viewOnGitHub: '在 GitHub 上查看',
    helpTitle: '使用说明',
    versionLabel: '版本',

    // 帮助 - 顶部示意
    helpDiagramCaption: '放大同一处，拖动分界线看差异',

    // 帮助 - 放两张文件
    helpAddTitle: '放两张文件',
    helpAddDrop: '拖到窗口里，或点任意一侧选择文件。',
    helpAddPaste: '粘贴到空着的一侧；两侧都有时替换 A。',
    helpAddSample: '没有素材？先点「用样本试试」。',

    // 帮助 - 一起看
    helpCompareTitle: '一起看',
    helpCompareLead: '默认左右并排，缩放与平移保持同步。',
    helpSwipeDesc: '两侧都有文件后可用，拖动分界线对比同一处。',
    helpLockName: '锁定与独立',
    helpLockDesc: '默认锁定；解锁后图标转为琥珀色，可单独移动一侧对齐。',
    helpResetDesc: '回到适配比例、位置居中，并重新锁定；动图与视频停在起点。',

    // 帮助 - 交互手势
    helpGesturesTitle: '手势',
    dragToPan: '拖拽平移',
    dragToPanDesc: '按住左键拖动内容，查看不同区域',
    pinchToZoom: '双指缩放',
    pinchToZoomDesc: '触控板或触摸屏双指捏合',
    scrollToZoom: '滚轮缩放',
    scrollToZoomDesc: '以光标为中心连续缩放',
    trackpadPan: '触控板平移',
    trackpadPanDesc: '双指滑动移动内容',

    // 帮助 - 键盘
    helpKeyboardTitle: '键盘',
    helpKeyPan: '图片平移',
    helpKeySeek: '动图或视频 ±0.5 秒',
    helpKeyPlay: '播放 / 暂停',
    helpKeySpace: '空格',
    helpKeyClose: '关闭说明',

    // 帮助 - 细节
    helpDetailsTitle: '细节',
    helpDetailZoom: '缩放范围 0.1x–10x：顶栏 +/− 每步 1.25 倍，滚轮或捏合可连续调整。顶栏读数按原始像素计，点击可在「适配」与 1:1 之间切换。',
    helpDetailAnimation: '动图停在首帧；只有多帧文件显示播放控件。锁定时按各自时长的百分比定位，播放保持原速。',
    helpDetailPrivacy: '文件只在浏览器本地处理，不上传服务器；关闭页面即清理。',

    // 对话框按钮
    close: '关闭',
    gotIt: '明白了',

    // 清空确认
    cancel: '取消',
    clearConfirmTitle: '清空两侧？',
    clearConfirmBody: '两侧的文件都会被移除，需要重新选择；动图与视频退回起点。'
};
