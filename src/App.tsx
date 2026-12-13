import { AuctionProvider, useAuction } from './context/AuctionContext';
import { LiveAuctionView } from './components/LiveAuctionView';
import { LobbyView } from './components/LobbyView';
import { LotHistoryModal } from './components/LotHistoryModal';
import { SummaryView } from './components/SummaryView';

function AuctionAppShell() {
  const { screen } = useAuction();

  return (
    <>
      {screen === 'lobby' && <LobbyView />}
      {screen === 'auction' && <LiveAuctionView />}
      {screen === 'summary' && <SummaryView />}
      <LotHistoryModal />
    </>
  );
}

export default function App() {
  return (
    <AuctionProvider>
      <AuctionAppShell />
    </AuctionProvider>
  );
}
