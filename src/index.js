import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import TabletView from './TabletView';
import AuthGate from './AuthGate';

// URLに ?view=tablet を付けてアクセスすると、作業者用タブレット画面を表示する
// 例: https://（このアプリのURL）/?view=tablet
const isTablet = new URLSearchParams(window.location.search).get('view') === 'tablet';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    {isTablet
      ? <AuthGate screen="worker" title="📋 本日の作業"><TabletView /></AuthGate>
      : <AuthGate screen="admin" title="🏭 反射材コーンカバー 生産管理ツール"><App /></AuthGate>}
  </React.StrictMode>
);
