import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import CountdownTimer from './components/CountdownTimer';

const API_URL = 'http://localhost:5000/api/mfa';

export default function App() {
  const [logs, setLogs] = useState([]);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    phone_number: '',
    auth_method: 'Email OTP'
  });

  const fetchLogs = async () => {
    try {
      const res = await axios.get(API_URL);
      setLogs(res.data);
    } catch (err) {
      toast.error('Failed to parse verification history log stream.');
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!formData.username || !formData.email) {
      toast.error('Please input mandatory context vectors.');
      return;
    }
    try {
      await axios.post(`${API_URL}/generate`, formData);
      toast.success('MFA Verification challenge dispatched.');
      setShowGenerateModal(false);
      setFormData({ username: '', email: '', phone_number: '', auth_method: 'Email OTP' });
      fetchLogs();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Generation Exception.');
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otpInput) {
      toast.error('Token validation field can not remain null.');
      return;
    }
    try {
      const res = await axios.post(`${API_URL}/verify`, {
        auth_id: selectedRecord.auth_id,
        otp_code: otpInput
      });
      if (res.data.success) toast.success(res.data.message);
      setShowVerifyModal(false);
      setOtpInput('');
      fetchLogs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification Error.');
      setShowVerifyModal(false);
      setOtpInput('');
      fetchLogs();
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`${API_URL}/${selectedRecord.auth_id}`);
      toast.success('Log record dropped out of local DB scope.');
      setShowDeleteModal(false);
      fetchLogs();
    } catch (err) {
      toast.error('Purge error executed.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 font-sans antialiased text-slate-800">
      <Toaster position="top-right" />
      
      <div className="max-w-7xl mx-auto">
        <header className="flex justify-between items-center mb-8 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Multi-Factor Authentication Hub</h1>
            <p className="text-sm text-slate-500 mt-1">Audit verification tracking logs and lifecycle context instances.</p>
          </div>
          <button 
            onClick={() => setShowGenerateModal(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
          >
            Generate New OTP
          </button>
        </header>

        {/* Audit Log Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="p-4">Auth ID</th>
                  <th className="p-4">Identity Context</th>
                  <th className="p-4">Method Vector</th>
                  <th className="p-4">Token Value</th>
                  <th className="p-4">Timer Lifecycle</th>
                  <th className="p-4">Verification Status</th>
                  <th className="p-4">Metadata Scope</th>
                  <th className="p-4 text-right">Runtime Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-8 text-center text-slate-400">No MFA transactions compiled inside memory layout space.</td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.auth_id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-mono text-xs text-slate-400">#{log.auth_id}</td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-900">{log.username}</div>
                        <div className="text-xs text-slate-400">{log.email}</div>
                        {log.phone_number && <div className="text-xs text-slate-400">{log.phone_number}</div>}
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                          {log.auth_method}
                        </span>
                      </td>
                      <td className="p-4 font-mono font-bold tracking-wider text-indigo-600">{log.otp_code || '—'}</td>
                      <td className="p-4">
                        <CountdownTimer expiresAt={log.otp_expires_at} status={log.verification_status} />
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          log.verification_status === 'Verified' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          log.verification_status === 'Pending' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          log.verification_status === 'Expired' ? 'bg-slate-100 text-slate-600' : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {log.verification_status}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-slate-400 max-w-[180px] truncate">
                        <div>IP: {log.ip_address}</div>
                        <div className="truncate" title={log.device_info}>UA: {log.device_info}</div>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {log.verification_status === 'Pending' && (
                          <button
                            onClick={() => { setSelectedRecord(log); setShowVerifyModal(true); }}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-900 px-2.5 py-1.5 rounded bg-indigo-50 hover:bg-indigo-100 transition-all"
                          >
                            Verify
                          </button>
                        )}
                        <button
                          onClick={() => { setSelectedRecord(log); setShowDeleteModal(true); }}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-900 px-2.5 py-1.5 rounded bg-rose-50 hover:bg-rose-100 transition-all"
                        >
                          Purge
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL: GENERATE OBJECT */}
        {showGenerateModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-100 max-w-md w-full p-6 relative">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Initialize Verification Profile Challenge</h3>
              <form onSubmit={handleGenerate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Username *</label>
                  <input type="text" required className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-indigo-500" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Email *</label>
                  <input type="email" required className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-indigo-500" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Phone Number (Optional)</label>
                  <input type="text" className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-indigo-500" value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Channel Vector *</label>
                  <select className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-indigo-500 bg-white" value={formData.auth_method} onChange={e => setFormData({...formData, auth_method: e.target.value})}>
                    <option value="Email OTP">Email OTP</option>
                    <option value="SMS OTP">SMS OTP</option>
                    <option value="Authenticator App">Authenticator App</option>
                    <option value="Security Key">Security Key</option>
                  </select>
                </div>
                <div className="flex justify-end space-x-3 pt-2">
                  <button type="button" onClick={() => setShowGenerateModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-all">Cancel</button>
                  <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all shadow-sm">Dispatch Token</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: VERIFY OBJECT */}
        {showVerifyModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-100 max-w-sm w-full p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-2">Process Token Challenge</h3>
              <p className="text-xs text-slate-400 mb-4">Validate payload for execution mapping context of <span className="font-semibold text-slate-700">{selectedRecord?.username}</span>.</p>
              <form onSubmit={handleVerify} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Input Verification String</label>
                  <input type="text" required maxLength="10" placeholder="e.g. 123456" className="w-full border border-slate-200 rounded-lg p-3 text-center text-xl font-mono font-bold tracking-widest focus:outline-none focus:border-indigo-500" value={otpInput} onChange={e => setOtpInput(e.target.value)} />
                </div>
                <div className="flex justify-end space-x-3">
                  <button type="button" onClick={() => setShowVerifyModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-all">Abort</button>
                  <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all shadow-sm">Evaluate Token</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: CONFIRM DELETE */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl border border-slate-100 max-w-sm w-full p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-2">Purge Transaction Footprint?</h3>
              <p className="text-xs text-slate-400 mb-6">This operation cleanly drops target record context # {selectedRecord?.auth_id} permanently from tracking views.</p>
              <div className="flex justify-end space-x-3">
                <button type="button" onClick={() => setShowDeleteModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-all">Drop Action</button>
                <button type="button" onClick={handleDelete} className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-all shadow-sm">Confirm Purge</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}