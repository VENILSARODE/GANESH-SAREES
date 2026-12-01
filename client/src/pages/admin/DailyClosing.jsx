import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatAmount } from '../../utils/numberHelper';
import { formatDate, formatTime, formatDateTime, formatDateForFilename } from '../../utils/dateHelper';
import {
  Lock,
  Landmark,
  FileText,
  Coins,
  Calendar,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  User,
  History,
  Download,
  FileSpreadsheet,
  ChevronDown
} from 'lucide-react';

const DailyClosing = () => {
  const toast = useToast();
  const { user } = useAuth();

  const [activeShift, setActiveShift] = useState(null);
  const [shiftLoading, setShiftLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [shiftHistory, setShiftHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Dropdown states for download option menus
  const [showHeaderDropdown, setShowHeaderDropdown] = useState(false);
  const [showAuditDropdown, setShowAuditDropdown] = useState(false);

  // Opening shift register inputs
  const [openingCash, setOpeningCash] = useState('');

  // Closing shift register inputs
  const [actualCash, setActualCash] = useState('');
  const [notes, setNotes] = useState('');

  const isManagerOrAdmin = user && ['admin', 'pos_manager'].includes(user.role);

  // Fetch active shift status
  const fetchActiveShift = async () => {
    try {
      const res = await api.get('/pos/shift/active');
      if (res.data.success) {
        setActiveShift(res.data.shift);
      }
    } catch (err) {
      toast.showToast('Failed to check active shift status', 'error');
    } finally {
      setShiftLoading(false);
    }
  };

  // Fetch shift history logs (For Managers/Admins only)
  const fetchShiftHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await api.get('/pos/shift/history');
      if (res.data.success) {
        setShiftHistory(res.data.shifts);
      }
    } catch (err) {
      console.error('Failed to load past shift logs', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveShift();
    if (isManagerOrAdmin) {
      fetchShiftHistory();
    }
  }, [user]);

  // Handle Opening a new Shift
  const handleOpenShift = async (e) => {
    e.preventDefault();
    if (openingCash === '' || isNaN(openingCash) || parseFloat(openingCash) < 0) {
      toast.showToast('Please enter a valid non-negative opening cash amount.', 'warning');
      return;
    }

    setSubmitLoading(true);
    try {
      const res = await api.post('/pos/shift/start', { openingCash: parseFloat(openingCash) });
      if (res.data.success) {
        toast.showToast('Shift register started successfully!', 'success');
        setActiveShift(res.data.shift);
        setOpeningCash('');
        // Trigger window update event for sidebar
        window.dispatchEvent(new Event('pos_shift_updated'));
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to start shift register.', 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  // Handle Closing current Shift
  const handleCloseShift = async (e) => {
    e.preventDefault();
    if (actualCash === '' || isNaN(actualCash) || parseFloat(actualCash) < 0) {
      toast.showToast('Please enter the actual physical cash amount in register.', 'warning');
      return;
    }

    setSubmitLoading(true);
    try {
      const res = await api.post('/pos/shift/close', {
        actualCash: parseFloat(actualCash),
        notes
      });
      if (res.data.success) {
        toast.showToast('Shift register closed successfully!', 'success');
        setActiveShift(null);
        setActualCash('');
        setNotes('');
        // Trigger window update event for sidebar
        window.dispatchEvent(new Event('pos_shift_updated'));
        if (isManagerOrAdmin) {
          fetchShiftHistory();
        }
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to close shift register.', 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  // Export Shift Logs to CSV / Excel sheet
  const downloadShiftAuditLogs = (format = 'excel') => {
    if (!shiftHistory || shiftHistory.length === 0) {
      toast.showToast('No physical cash count or shift audit records found to export.', 'warning');
      return;
    }

    try {
      const headers = [
        'Shift Date & Time',
        'Shift Status',
        'Cashier Name',
        'Opening Cash Float (INR)',
        'Cash Sales (INR)',
        'Cash Refunds (INR)',
        'Discounts (INR)',
        'Expected Drawer Cash (INR)',
        'Actual Physical Cash Count (INR)',
        'Register Discrepancy Amount (INR)',
        'Discrepancy Result',
        'Shift Notes'
      ];

      const rows = shiftHistory.map((s) => {
        const expected = s.expectedCash !== undefined 
          ? s.expectedCash 
          : Number(s.openingCash || 0) + Number(s.cashSales || 0) - Number(s.cashRefunds || 0);
        const actual = s.actualCash !== undefined ? s.actualCash : 'N/A';
        const diff = s.difference !== undefined 
          ? s.difference 
          : (s.actualCash !== undefined ? Number(s.actualCash) - expected : 0);
        
        let resultLabel = 'Balanced';
        if (diff < 0) resultLabel = 'Shortage';
        else if (diff > 0) resultLabel = 'Overage';

        return [
          formatDateTime(s.startTime),
          s.status === 'open' ? 'Active Shift' : 'Closed',
          s.cashier?.name || 'Unknown',
          formatAmount(s.openingCash),
          formatAmount(s.cashSales),
          formatAmount(s.cashRefunds),
          formatAmount(s.discounts || 0),
          formatAmount(expected),
          actual !== 'N/A' ? formatAmount(actual) : 'N/A',
          formatAmount(diff),
          resultLabel,
          s.notes || ''
        ];
      });

      const csvContent = [
        headers.join(','),
        ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      const dateStr = formatDateForFilename();
      const filename = format === 'excel'
        ? `Physical_Cash_Count_Audit_Sheet_${dateStr}.csv`
        : `Physical_Cash_Count_Audit_Logs_${dateStr}.csv`;
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.showToast(`Physical cash count audit ${format === 'excel' ? 'Excel sheet' : 'CSV'} downloaded!`, 'success');
    } catch (err) {
      toast.showToast('Failed to download physical cash count records', 'error');
    }
  };

  if (shiftLoading) return <Loader />;

  // Calculated expected cash values
  const expectedCash = activeShift
    ? Number(activeShift.openingCash) + Number(activeShift.cashSales) - Number(activeShift.cashRefunds)
    : 0;

  const discrepancy = actualCash !== '' ? Number(actualCash) - expectedCash : null;

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800 flex items-center gap-2">
            <Lock className="text-saree-maroon" /> Cash Register & Shift Closing
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Manage counter drawer sessions, record opening floats, and submit daily cashier reconciliations.
          </p>
        </div>

        {/* TOP RIGHT EXPORT DROPDOWN BUTTON */}
        {isManagerOrAdmin && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowHeaderDropdown(prev => !prev)}
              className="flex items-center gap-2 px-4 py-2.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-bold text-xs uppercase tracking-wider rounded-lg shadow-md transition"
            >
              <Download size={16} />
              <span>Download Report</span>
              <ChevronDown size={14} className={`transition-transform duration-200 ${showHeaderDropdown ? 'rotate-180' : ''}`} />
            </button>

            {showHeaderDropdown && (
              <div 
                className="absolute right-0 mt-2 w-56 bg-white border border-gray-100 rounded-xl shadow-xl z-30 overflow-hidden py-1 divide-y divide-gray-100 animate-in fade-in slide-in-from-top-2 duration-200"
                onMouseLeave={() => setShowHeaderDropdown(false)}
              >
                <button
                  type="button"
                  onClick={() => {
                    downloadShiftAuditLogs('excel');
                    setShowHeaderDropdown(false);
                  }}
                  className="w-full text-left px-4 py-3 text-xs font-semibold text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2.5 transition"
                >
                  <FileSpreadsheet size={16} className="text-emerald-600 flex-shrink-0" />
                  <div>
                    <span className="block font-bold">Excel Sheet (.xlsx)</span>
                    <span className="text-[10px] text-gray-400 font-normal">Spreadsheet format for Excel</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadShiftAuditLogs('csv');
                    setShowHeaderDropdown(false);
                  }}
                  className="w-full text-left px-4 py-3 text-xs font-semibold text-gray-700 hover:bg-saree-gold/10 hover:text-saree-maroon flex items-center gap-2.5 transition"
                >
                  <FileText size={16} className="text-saree-maroon flex-shrink-0" />
                  <div>
                    <span className="block font-bold">CSV Document (.csv)</span>
                    <span className="text-[10px] text-gray-400 font-normal">Standard comma separated values</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* SHIFT CONTROL ACTION FORM (5 Cols) */}
        <div className="lg:col-span-5 bg-white border border-gray-100 p-6 rounded-lg shadow-sm space-y-5">
          
          {/* Case 1: No Shift is Active */}
          {!activeShift ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-saree-maroon font-bold uppercase tracking-wider text-sm">
                <Coins size={18} />
                <h2>Open Cash Register</h2>
              </div>
              <p className="text-xs text-gray-500">
                You currently do not have an active shift register. Set your opening cash float to activate POS checkout billing.
              </p>

              <form onSubmit={handleOpenShift} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                    Opening Cash Float (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 5000"
                    required
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 font-bold text-saree-maroon focus:outline-none focus:border-saree-gold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    value={openingCash}
                    onChange={(e) => setOpeningCash(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitLoading}
                  className="w-full bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal py-3 rounded-lg font-bold uppercase tracking-wider text-xs shadow-md transition flex items-center justify-center gap-1.5"
                >
                  <Sparkles size={14} /> Start Shift Session
                </button>
              </form>
            </div>
          ) : (
            /* Case 2: Active Shift in Progress - Show Closing Drawer Sheet */
            <div className="space-y-5 text-xs">
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="text-sm font-bold text-saree-maroon uppercase tracking-wider flex items-center gap-1.5">
                  <Landmark size={16} /> End Shift Closing Sheet
                </h2>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase">
                  ACTIVE
                </span>
              </div>

              <div className="space-y-3">
                {/* Details layout */}
                <div className="grid grid-cols-2 gap-2 text-[10px] bg-gray-50 p-2.5 rounded border border-gray-100 font-semibold text-gray-600">
                  <div>Cashier: <span className="font-bold text-gray-800">{user?.name}</span></div>
                  <div>Started: <span className="font-bold text-gray-800">{formatTime(activeShift.startTime)}</span></div>
                </div>

                {/* Stat details */}
                <div className="space-y-2">
                  <div className="flex justify-between border-b py-1.5 text-gray-600">
                    <span>Opening Cash Float:</span>
                    <span className="font-bold text-gray-800">₹{formatAmount(activeShift.openingCash)}</span>
                  </div>
                  <div className="flex justify-between border-b py-1.5 text-gray-600">
                    <span>Cash Sales:</span>
                    <span className="font-bold text-gray-800">₹{formatAmount(activeShift.cashSales)}</span>
                  </div>
                  <div className="flex justify-between border-b py-1.5 text-gray-600">
                    <span>Cash Refunds / Returns:</span>
                    <span className="font-bold text-red-500">-₹{formatAmount(activeShift.cashRefunds)}</span>
                  </div>
                  <div className="flex justify-between border-b py-1.5 text-gray-600">
                    <span>Promo Discounts Given:</span>
                    <span className="font-bold text-gray-700">₹{formatAmount(activeShift.discounts)}</span>
                  </div>

                  <div className="flex justify-between bg-saree-cream/15 p-2 rounded text-gray-700 font-bold mt-2">
                    <span>Expected Drawer Cash:</span>
                    <span className="text-saree-maroon font-extrabold text-sm">₹{formatAmount(expectedCash)}</span>
                  </div>
                  <span className="text-[9px] text-gray-400 block mt-0.5">Expected: (Opening Cash + Cash Sales) - Refunds</span>
                </div>

                <hr className="my-4 border-gray-100" />

                {/* Form inputs */}
                <form onSubmit={handleCloseShift} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-saree-maroon uppercase mb-1">
                      Actual Physical Cash Count (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Count and enter physical cash..."
                      required
                      className="w-full bg-[#FFFDF9] border border-saree-gold rounded-lg p-2.5 font-bold text-saree-maroon text-sm focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      value={actualCash}
                      onChange={(e) => setActualCash(e.target.value)}
                    />
                  </div>

                  {discrepancy !== null && (
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                        Register Cash discrepancy
                      </label>
                      <div className={`w-full border rounded-lg p-2.5 font-bold text-sm ${
                        discrepancy < 0 ? 'bg-red-50 text-red-600 border-red-200' : discrepancy > 0 ? 'bg-green-50 text-green-600 border-green-200' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {discrepancy > 0 ? '+' : discrepancy < 0 ? '-' : ''}₹{formatAmount(Math.abs(discrepancy))}
                        {discrepancy < 0 ? ' (Shortage)' : discrepancy > 0 ? ' (Overage)' : ' (Balanced)'}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Shift Notes / Discrepancy Reasons
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Add notes about drawer count or shift corrections..."
                      className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 focus:outline-none text-xs"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitLoading}
                    className="w-full bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal py-3 rounded-lg font-bold uppercase tracking-wider text-xs shadow-md transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <Lock size={14} /> Close Cash Register Shift
                  </button>
                </form>
              </div>
            </div>
          )}

        </div>

        {/* PAST REGISTER SHIFTS AUDIT VIEW (7 Cols) */}
        <div className="lg:col-span-7 bg-white border border-gray-100 p-6 rounded-lg shadow-sm space-y-4">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-sm font-bold text-saree-maroon uppercase tracking-wider flex items-center gap-1.5">
              <History size={16} /> Register Shifts Audit Logs
            </h2>
            {isManagerOrAdmin && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAuditDropdown(prev => !prev)}
                  className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded transition"
                >
                  <FileSpreadsheet size={13} />
                  <span>Export Logs</span>
                  <ChevronDown size={12} className={`transition-transform duration-200 ${showAuditDropdown ? 'rotate-180' : ''}`} />
                </button>

                {showAuditDropdown && (
                  <div 
                    className="absolute right-0 mt-1 w-48 bg-white border border-gray-100 rounded-lg shadow-lg z-30 overflow-hidden py-1 divide-y divide-gray-100"
                    onMouseLeave={() => setShowAuditDropdown(false)}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        downloadShiftAuditLogs('excel');
                        setShowAuditDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 text-[11px] font-semibold text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 transition"
                    >
                      <FileSpreadsheet size={14} className="text-emerald-600 flex-shrink-0" />
                      <span>Excel Sheet (.xlsx)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        downloadShiftAuditLogs('csv');
                        setShowAuditDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 text-[11px] font-semibold text-gray-700 hover:bg-saree-gold/10 hover:text-saree-maroon flex items-center gap-2 transition"
                    >
                      <FileText size={14} className="text-saree-maroon flex-shrink-0" />
                      <span>CSV Document (.csv)</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {!isManagerOrAdmin ? (
            <div className="bg-amber-50 border border-amber-200 text-amber-700 p-4 rounded-lg flex gap-3 text-xs">
              <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
              <p>
                Staff Access Restricted. Daily registers histories and difference audit logs are only available to POS Managers and Admins.
              </p>
            </div>
          ) : historyLoading ? (
            <div className="py-20 flex justify-center"><Loader size="large" /></div>
          ) : shiftHistory.length === 0 ? (
            <p className="text-xs text-gray-400 italic text-center py-10">No shift history logs found.</p>
          ) : (
            <div className="divide-y divide-gray-100 max-h-[550px] overflow-y-auto pr-2 space-y-4">
              {shiftHistory.map((s) => (
                <div key={s._id} className="py-3.5 text-xs space-y-2 first:pt-0">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-800 flex items-center gap-1">
                      <Calendar size={12} className="text-saree-gold" />
                      {formatDate(s.startTime)} &bull; {formatTime(s.startTime)}
                    </span>
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full ${
                      s.status === 'open' 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : s.difference < 0 
                          ? 'bg-red-100 text-red-800' 
                          : s.difference > 0 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-600'
                    }`}>
                      {s.status === 'open' ? 'Active Shift' : `Diff: ${s.difference > 0 ? '+' : s.difference < 0 ? '-' : ''}₹${formatAmount(Math.abs(s.difference))}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[10px] text-gray-500 font-semibold">
                    <div>Opening: <span className="text-gray-700">₹{formatAmount(s.openingCash)}</span></div>
                    <div>Expected: <span className="text-gray-700">₹{formatAmount(s.expectedCash || 0)}</span></div>
                    <div>Actual Count: <span className="text-gray-700">{s.actualCash !== undefined ? `₹${formatAmount(s.actualCash)}` : 'N/A'}</span></div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-400">
                    <p className="flex items-center gap-1">
                      <User size={10} />
                      Cashier: <span className="font-semibold text-gray-600">{s.cashier?.name}</span>
                    </p>
                    <p>Cash Sales: <span className="font-semibold text-gray-600">₹{formatAmount(s.cashSales)}</span></p>
                  </div>

                  {s.notes && (
                    <p className="text-[10px] text-gray-400 bg-gray-50 p-2 rounded italic">Notes: {s.notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default DailyClosing;
