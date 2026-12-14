import { Route, Routes } from 'react-router-dom'
import { Link } from 'react-router-dom'
import TopBar from './components/TopBar'
import Booking from './screens/Booking'
import BookingSuccess from './screens/BookingSuccess'
import Chat from './screens/Chat'
import Consent from './screens/Consent'
import End from './screens/End'
import Entry from './screens/Entry'
import Me from './screens/Me'
import Policy from './screens/Policy'
import PolicyDetail from './screens/PolicyDetail'
import Sites from './screens/Sites'

function NotFound() {
  return (
    <div className="page">
      <h1 className="h1">页面不存在</h1>
      <p className="p">链接可能已失效。</p>
      <Link className="btn" to="/">
        回首页
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <div className="app">
      {/* 全站固定顶部条：7 个屏都能看到 AI 标识与转人工入口 */}
      <TopBar />
      <Routes>
        <Route path="/" element={<Entry />} />
        <Route path="/consent" element={<Consent />} />
        <Route path="/policy-detail" element={<PolicyDetail />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/policy" element={<Policy />} />
        <Route path="/sites" element={<Sites />} />
        <Route path="/booking" element={<Booking />} />
        <Route path="/booking/success" element={<BookingSuccess />} />
        <Route path="/me" element={<Me />} />
        <Route path="/end" element={<End />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  )
}
