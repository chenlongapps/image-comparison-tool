/**
 * 英文翻译文件
 *
 * 包含应用所有界面的英文翻译文本
 * 与中文翻译文件保持相同的键名结构，以便于切换语言
 */

import type { Translations } from './zh';

/**
 * 英文翻译对象
 *
 * 包含以下分类的翻译：
 * - 通用 UI 文本（按钮、标签等）
 * - 状态消息（加载、错误、成功等）
 * - 帮助文档（开始使用、手势、FAQ）
 */
export const en: Translations = {
    // 通用 UI 文本
    imageCompare: 'Media Compare',
    clear: 'Clear',
    more: 'More actions',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Reset',
    zoomFit: 'Fit',
    zoomToActual: 'Show actual pixels at 1:1',
    zoomToFit: 'Fit to panel',
    lockView: 'Lock View (Sync Move)',
    unlockView: 'Unlock View (Allow Independent Move)',

    swipeCompare: 'Swipe compare',
    swipeNeedsTwo: 'Add two files to compare with a divider',
    swipePosition: 'Comparison divider',

    // 开场状态（两侧都没有媒体时）
    openTitle: 'Two images, side by side',
    openBody: 'Drop two images, animations or videos and they sit side by side. Zoom, pan and playback stay in sync.',
    openChoose: 'Choose files',
    openSample: 'Try a sample',
    openFormats: 'JPG · PNG · GIF · APNG · WebP · SVG · MP4 · WebM · MOV',
    sampleLoaded: 'Sample loaded — zoom in to see the difference',
    tooManyFiles: 'Two at a time — using the first two',

    // 状态消息
    processing: 'Processing...',
    dropOrClick: 'Drop or click to upload images, animations, or videos',
    dropSecond: 'Add one more here to compare with {side}',
    loadError: 'Failed to load, please check the file format',
    animationResourceError: 'Browser resources could not decode this animation; the previous media was kept',
    animationDecodeError: 'Could not decode the animation; the previous media was kept',
    playbackProgress: 'Playback progress',
    play: 'Play',
    pause: 'Pause',
    mute: 'Mute',
    unmute: 'Unmute',
    deleteMedia: 'Remove media',

    // 语言切换
    language: 'English',
    switchTo: '中',

    // 粘贴功能
    pasteSuccess: 'Content pasted to {side}',
    // 帮助系统
    help: 'Help',
    viewOnGitHub: 'View on GitHub',
    helpTitle: 'How it works',
    versionLabel: 'Version',

    // 帮助 - 顶部示意
    helpDiagramCaption: 'Zoom in together, then drag the divider to compare the same spot',

    // 帮助 - 放两张文件
    helpAddTitle: 'Add two files',
    helpAddDrop: 'Drop them anywhere, or click either side to choose a file.',
    helpAddPaste: 'Paste fills the empty side, or replaces A when both are full.',
    helpAddSample: 'None handy? Start with a sample.',

    // 帮助 - 一起看
    helpCompareTitle: 'Compare',
    helpCompareLead: 'Both sides sit side by side and share zoom and pan.',
    helpSwipeDesc: 'Available with two files — drag the divider to compare the same spot.',
    helpLockName: 'Locked or independent',
    helpLockDesc: 'Locked by default. Unlock it for an amber icon, then move each side on its own to line them up.',
    helpResetDesc: 'Back to the fit scale, centred and locked again; animations and videos pause at the start.',

    // 帮助 - 交互手势
    helpGesturesTitle: 'Gestures',
    dragToPan: 'Drag to pan',
    dragToPanDesc: 'Hold the left button and drag',
    pinchToZoom: 'Pinch to zoom',
    pinchToZoomDesc: 'Two fingers on a trackpad or screen',
    scrollToZoom: 'Scroll to zoom',
    scrollToZoomDesc: 'Zooms around the cursor',
    trackpadPan: 'Trackpad pan',
    trackpadPanDesc: 'Two-finger swipe moves the media',

    // 帮助 - 键盘
    helpKeyboardTitle: 'Keyboard',
    helpKeyPan: 'Pan images',
    helpKeySeek: 'Animation or video ±0.5s',
    helpKeyPlay: 'Play / pause',
    helpKeySpace: 'Space',
    helpKeyClose: 'Close this guide',

    // 帮助 - 细节
    helpDetailsTitle: 'Good to know',
    helpDetailZoom: 'Zoom runs 0.1x–10x: each +/- step is 1.25×, and the wheel or a pinch is continuous. The toolbar readout counts real pixels — click it to switch between Fit and 1:1.',
    helpDetailAnimation: 'Animations wait on the first frame; only multi-frame files show playback controls. Locked sides seek by relative progress and keep their own speed.',
    helpDetailPrivacy: 'Files stay in the browser — nothing is uploaded, and they clear when you close the page.',

    // 对话框按钮
    close: 'Close',
    gotIt: 'Got it',

    // 清空确认
    cancel: 'Cancel',
    clearConfirmTitle: 'Clear both sides?',
    clearConfirmBody: 'Both files are removed and you will need to pick them again; animations and videos go back to the start.'
};
