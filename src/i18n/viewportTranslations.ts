import { LanguageCode, OrientationMode } from '../game/types';

export interface ViewportStrings {
  orientation: string;
  orientAuto: string;
  orientLandscape: string;
  orientPortrait: string;
  fullscreen: string;
  exitFullscreen: string;
  fullscreenBlocked: string;
  rotateToLandscape: string;
  rotateToPortrait: string;
  dismissHint: string;
}

export const VIEWPORT_TRANSLATIONS: Record<LanguageCode, ViewportStrings> = {
  en: {
    orientation: 'Orientation',
    orientAuto: 'Auto',
    orientLandscape: 'Landscape',
    orientPortrait: 'Portrait',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    fullscreenBlocked: 'Fullscreen is blocked in this embedded view. Open standalone for fullscreen.',
    rotateToLandscape: 'Rotate your device to landscape for the widest view.',
    rotateToPortrait: 'Rotate your device to portrait for full vertical view.',
    dismissHint: 'Dismiss',
  },
  ar: {
    orientation: 'الاتجاه',
    orientAuto: 'تلقائي',
    orientLandscape: 'أفقي',
    orientPortrait: 'عمودي',
    fullscreen: 'ملء الشاشة',
    exitFullscreen: 'إنهاء ملء الشاشة',
    fullscreenBlocked: 'ملء الشاشة محجوب داخل هذا الإطار. افتح اللعبة في نافذة مستقلة لملء الشاشة.',
    rotateToLandscape: 'أدر جهازك للوضع الأفقي للحصول على أوسع رؤية.',
    rotateToPortrait: 'أدر جهازك للوضع العمودي للحصول على الرؤية الكاملة.',
    dismissHint: 'إغلاق',
  },
  fr: {
    orientation: 'Orientation',
    orientAuto: 'Auto',
    orientLandscape: 'Paysage',
    orientPortrait: 'Portrait',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    fullscreenBlocked: 'Le plein écran est bloqué dans cet aperçu intégré. Ouvrez en mode autonome.',
    rotateToLandscape: 'Tournez votre appareil en paysage pour une vue plus large.',
    rotateToPortrait: 'Tournez votre appareil en portrait pour la vue verticale.',
    dismissHint: 'Fermer',
  },
  es: {
    orientation: 'Orientación',
    orientAuto: 'Auto',
    orientLandscape: 'Horizontal',
    orientPortrait: 'Vertical',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    fullscreenBlocked: 'Pantalla completa bloqueada en este marco. Ábrelo de forma independiente.',
    rotateToLandscape: 'Gira tu dispositivo en horizontal para una vista más amplia.',
    rotateToPortrait: 'Gira tu dispositivo en vertical para la vista completa.',
    dismissHint: 'Ocultar',
  },
  pt: {
    orientation: 'Orientação',
    orientAuto: 'Auto',
    orientLandscape: 'Paisagem',
    orientPortrait: 'Retrato',
    fullscreen: 'Tela cheia',
    exitFullscreen: 'Sair da tela cheia',
    fullscreenBlocked: 'Tela cheia bloqueada neste quadro. Abra em janela independente.',
    rotateToLandscape: 'Gire o aparelho para paisagem para uma visão mais ampla.',
    rotateToPortrait: 'Gire o aparelho para retrato para a visão vertical.',
    dismissHint: 'Fechar',
  },
  de: {
    orientation: 'Ausrichtung',
    orientAuto: 'Auto',
    orientLandscape: 'Querformat',
    orientPortrait: 'Hochformat',
    fullscreen: 'Vollbild',
    exitFullscreen: 'Vollbild beenden',
    fullscreenBlocked: 'Vollbild wird im eingebetteten Rahmen blockiert. Eigenständig öffnen.',
    rotateToLandscape: 'Drehe dein Gerät ins Querformat für die breiteste Ansicht.',
    rotateToPortrait: 'Drehe dein Gerät ins Hochformat für die volle Höhe.',
    dismissHint: 'Schließen',
  },
  it: {
    orientation: 'Orientamento',
    orientAuto: 'Auto',
    orientLandscape: 'Orizzontale',
    orientPortrait: 'Verticale',
    fullscreen: 'Schermo intero',
    exitFullscreen: 'Esci da schermo intero',
    fullscreenBlocked: 'Schermo intero bloccato in questa vista integrata. Apri in modo autonomo.',
    rotateToLandscape: 'Ruota il dispositivo in orizzontale per la vista più ampia.',
    rotateToPortrait: 'Ruota il dispositivo in verticale per la vista completa.',
    dismissHint: 'Chiudi',
  },
  ru: {
    orientation: 'Ориентация',
    orientAuto: 'Авто',
    orientLandscape: 'Альбом',
    orientPortrait: 'Портрет',
    fullscreen: 'Полный экран',
    exitFullscreen: 'Выйти из полного экрана',
    fullscreenBlocked: 'Полный экран заблокирован во встроенном окне. Откройте отдельно.',
    rotateToLandscape: 'Поверните устройство горизонтально для широкого обзора.',
    rotateToPortrait: 'Поверните устройство вертикально для полного обзора.',
    dismissHint: 'Скрыть',
  },
  tr: {
    orientation: 'Yönlendirme',
    orientAuto: 'Otomatik',
    orientLandscape: 'Yatay',
    orientPortrait: 'Dikey',
    fullscreen: 'Tam Ekran',
    exitFullscreen: 'Tam Ekrandan Çık',
    fullscreenBlocked: 'Gömülü görünümde tam ekran engellendi. Bağımsız pencerede açın.',
    rotateToLandscape: 'En geniş görünüm için cihazı yatay çevirin.',
    rotateToPortrait: 'Tam dikey görünüm için cihazı dikey çevirin.',
    dismissHint: 'Kapat',
  },
  zh: {
    orientation: '屏幕方向',
    orientAuto: '自动',
    orientLandscape: '横屏',
    orientPortrait: '竖屏',
    fullscreen: '全屏',
    exitFullscreen: '退出全屏',
    fullscreenBlocked: '当前嵌入窗口禁止全屏，请独立打开以使用全屏。',
    rotateToLandscape: '请将设备横置以获得更宽广的视野。',
    rotateToPortrait: '请将设备竖置以获得完整的纵向视野。',
    dismissHint: '关闭',
  },
  ja: {
    orientation: '画面の向き',
    orientAuto: '自動',
    orientLandscape: '横向き',
    orientPortrait: '縦向き',
    fullscreen: '全画面',
    exitFullscreen: '全画面を終了',
    fullscreenBlocked: '埋め込み表示では全画面が制限されています。単独で開いてください。',
    rotateToLandscape: 'より広い視野のため端末を横向きにしてください。',
    rotateToPortrait: '縦向きの全体表示のため端末を縦向きにしてください。',
    dismissHint: '閉じる',
  },
  ko: {
    orientation: '화면 방향',
    orientAuto: '자동',
    orientLandscape: '가로',
    orientPortrait: '세로',
    fullscreen: '전체 화면',
    exitFullscreen: '전체 화면 종료',
    fullscreenBlocked: '이 임베드 화면에서는 전체 화면이 차단됩니다. 단독 창으로 여세요.',
    rotateToLandscape: '더 넓은 시야를 위해 기기를 가로로 돌려주세요.',
    rotateToPortrait: '전체 세로 화면을 위해 기기를 세로로 돌려주세요.',
    dismissHint: '닫기',
  },
};

export function getViewportStrings(lang: LanguageCode): ViewportStrings {
  return VIEWPORT_TRANSLATIONS[lang] ?? VIEWPORT_TRANSLATIONS.en;
}

export function getOrientationLabel(lang: LanguageCode, mode: OrientationMode): string {
  const v = getViewportStrings(lang);
  switch (mode) {
    case 'auto':
      return v.orientAuto;
    case 'landscape':
      return v.orientLandscape;
    case 'portrait':
      return v.orientPortrait;
  }
}
