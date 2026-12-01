import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { INDIAN_STATES, validateGSTIN } from '../../utils/taxHelper';
import { formatDate, formatTime } from '../../utils/dateHelper';
import {
  Percent,
  Settings,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Save,
  Power,
  RotateCcw,
  Calendar,
  Layers,
  HelpCircle,
  ReceiptText,
  Building2,
  MapPin,
  TrendingUp,
  CreditCard,
  X
} from 'lucide-react';

const POSGstTax = () => {
  const toast = useToast();

  // Settings State
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [taxConfig, setTaxConfig] = useState({
    gstEnabled: true,
    gstin: '29ABCDE1234F1Z5',
    businessName: 'Ganesh Sarees',
    businessState: 'Karnataka',
    businessStateCode: '29',
    defaultGstRate: 5,
    cgstRate: 2.5,
    sgstRate: 2.5,
    igstRate: 5,
    defaultHsn: '5007',
    taxMode: 'inclusive'
  });

  // Toggle Warning Modal
  const [showToggleModal, setShowToggleModal] = useState(false);
  const [toggling, setToggling] = useState(false);

  // GST Report State
  const [reportLoading, setReportLoading] = useState(false);
  const [reportPreset, setReportPreset] = useState('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState(null);

  // Fetch initial Tax Settings
  const fetchTaxConfig = async () => {
    setLoading(true);
    try {
      const res = await api.get('/pos/tax-config');
      if (res.data.success && res.data.config) {
        setTaxConfig(res.data.config);
      }
    } catch (err) {
      toast.showToast('Failed to load GST & Tax configuration', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fetch GST Reports
  const fetchGSTReports = async () => {
    setReportLoading(true);
    try {
      const params = new URLSearchParams();
      if (reportPreset && reportPreset !== 'custom') {
        params.append('preset', reportPreset);
      }
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await api.get(`/pos/gst-reports?${params.toString()}`);
      if (res.data.success) {
        setReportData(res.data);
      }
    } catch (err) {
      console.error('Failed to load GST report', err);
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    fetchTaxConfig();
  }, []);

  useEffect(() => {
    fetchGSTReports();
  }, [reportPreset, startDate, endDate]);

  // Handle Default GST Rate Change (Auto-compute 50/50 CGST & SGST split)
  const handleDefaultRateChange = (rateVal) => {
    const rate = Math.max(0, parseFloat(rateVal) || 0);
    const half = rate / 2;
    setTaxConfig(prev => ({
      ...prev,
      defaultGstRate: rate,
      cgstRate: half,
      sgstRate: half,
      igstRate: rate
    }));
  };

  // Save Settings
  const handleSaveSettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    // Validations
    if (taxConfig.defaultGstRate < 0 || taxConfig.cgstRate < 0 || taxConfig.sgstRate < 0 || taxConfig.igstRate < 0) {
      toast.showToast('GST rates cannot be negative.', 'error');
      return;
    }

    if (taxConfig.gstin && !validateGSTIN(taxConfig.gstin)) {
      toast.showToast('Please enter a valid 15-character GSTIN format (e.g. 29ABCDE1234F1Z5).', 'warning');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/pos/tax-config', taxConfig);
      if (res.data.success) {
        setTaxConfig(res.data.config);
        toast.showToast('GST & Tax settings saved successfully!', 'success');
        fetchGSTReports();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to save GST settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Toggle Master GST Switch
  const handleConfirmToggle = async () => {
    setToggling(true);
    const newStatus = !taxConfig.gstEnabled;
    try {
      const res = await api.put('/pos/tax-config', { ...taxConfig, gstEnabled: newStatus });
      if (res.data.success) {
        setTaxConfig(res.data.config);
        toast.showToast(`GST is now ${newStatus ? 'ENABLED' : 'DISABLED'}.`, newStatus ? 'success' : 'info');
        setShowToggleModal(false);
        fetchGSTReports();
      }
    } catch (err) {
      toast.showToast('Failed to toggle GST status', 'error');
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader size="large" color="gold" />
      </div>
    );
  }

  const summary = reportData?.summary || {
    totalSales: 0,
    totalRefunds: 0,
    netCollections: 0,
    taxableAmount: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    totalGst: 0,
    ordersCount: 0
  };

  return (
    <div className="space-y-6">
        
        {/* ========================================================================= */}
        {/* 1. PAGE HEADER                                                            */}
        {/* ========================================================================= */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white p-5 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-saree-gold/15 text-saree-maroon flex items-center justify-center font-bold">
                <Percent size={20} />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold font-playfair text-gray-900 leading-tight">
                  GST & Tax Management
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  Configure store tax rules, GSTIN, rates, and inspect real-time sales GST liabilities.
                </p>
              </div>
            </div>
          </div>

          {/* Master GST ON/OFF Switch Pill */}
          <div className="flex items-center gap-3 bg-gray-50 p-2 rounded-xl border border-gray-200 self-start sm:self-auto">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">GST Status</span>
              <span className="flex items-center gap-1 text-xs font-black">
                <span className={`w-2 h-2 rounded-full ${taxConfig.gstEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`}></span>
                <span className={taxConfig.gstEnabled ? 'text-emerald-700' : 'text-gray-500'}>
                  {taxConfig.gstEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (taxConfig.gstEnabled) {
                  setShowToggleModal(true);
                } else {
                  handleConfirmToggle();
                }
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition shadow-sm flex items-center gap-1.5 ${
                taxConfig.gstEnabled
                  ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <Power size={14} />
              <span>{taxConfig.gstEnabled ? 'Disable GST' : 'Enable GST'}</span>
            </button>
          </div>
        </div>

        {/* GST Status Banner */}
        {!taxConfig.gstEnabled && (
          <div className="p-4 bg-amber-50 border-l-4 border-amber-500 rounded-r-lg text-xs text-amber-900 flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">GST Calculations are currently DISABLED</p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                New bills will not calculate or display CGST/SGST/IGST breakdown. Customer payable amounts remain unchanged based on selling prices.
              </p>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 2. CONFIGURABLE SETTINGS FORM                                             */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-[#FAF8F5] p-4 sm:p-5 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings size={18} className="text-saree-maroon" />
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                Store GST Configuration
              </h2>
            </div>
            <span className="text-[10px] text-gray-500 bg-white px-2.5 py-1 rounded border border-gray-200 font-medium">
              Tax Mode: <strong className="text-saree-maroon">GST-Inclusive</strong>
            </span>
          </div>

          <form onSubmit={handleSaveSettings} className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* Business Name */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Business / Store Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={taxConfig.businessName}
                    onChange={(e) => setTaxConfig({ ...taxConfig, businessName: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:border-saree-gold"
                    placeholder="e.g. Ganesh Sarees"
                  />
                  <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">Printed on tax invoice header</p>
              </div>

              {/* GSTIN */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Store GSTIN Number
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={taxConfig.gstin}
                    maxLength={15}
                    onChange={(e) => setTaxConfig({ ...taxConfig, gstin: e.target.value.toUpperCase() })}
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg pl-9 pr-3 py-2 text-xs font-mono font-bold tracking-wider focus:outline-none focus:border-saree-gold uppercase"
                    placeholder="e.g. 29ABCDE1234F1Z5"
                  />
                  <ReceiptText size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">15-digit Indian GST Identification Number</p>
              </div>

              {/* Business State */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Business Home State <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={taxConfig.businessState}
                    onChange={(e) => setTaxConfig({ ...taxConfig, businessState: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:border-saree-gold"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">Used to determine CGST+SGST vs IGST</p>
              </div>
            </div>

            {/* GST Rates Grid */}
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                <div className="flex items-center gap-1.5">
                  <Percent size={16} className="text-saree-maroon" />
                  <h3 className="text-xs font-bold text-gray-900 uppercase">Applicable GST Tax Rates</h3>
                </div>
                <span className="text-[10px] text-gray-500">
                  Intra-State: <strong>CGST + SGST</strong> &bull; Inter-State: <strong>IGST</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {/* Default GST Rate */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Default GST Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    value={taxConfig.defaultGstRate}
                    onChange={(e) => handleDefaultRateChange(e.target.value)}
                    className="w-full bg-white border border-saree-goldLight rounded-lg p-2 text-xs font-bold text-saree-maroon focus:outline-none focus:border-saree-gold text-center text-sm"
                  />
                  <p className="text-[9px] text-gray-400 text-center mt-0.5">Applies to all standard sarees</p>
                </div>

                {/* CGST Rate */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    CGST Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.05}
                    value={taxConfig.cgstRate}
                    onChange={(e) => setTaxConfig({ ...taxConfig, cgstRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                    className="w-full bg-white border border-gray-200 rounded-lg p-2 text-xs font-bold text-gray-800 focus:outline-none focus:border-saree-gold text-center text-sm"
                  />
                  <p className="text-[9px] text-gray-400 text-center mt-0.5">Central GST share (e.g. 2.5%)</p>
                </div>

                {/* SGST Rate */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    SGST Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.05}
                    value={taxConfig.sgstRate}
                    onChange={(e) => setTaxConfig({ ...taxConfig, sgstRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                    className="w-full bg-white border border-gray-200 rounded-lg p-2 text-xs font-bold text-gray-800 focus:outline-none focus:border-saree-gold text-center text-sm"
                  />
                  <p className="text-[9px] text-gray-400 text-center mt-0.5">State GST share (e.g. 2.5%)</p>
                </div>

                {/* IGST Rate */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    IGST Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    value={taxConfig.igstRate}
                    onChange={(e) => setTaxConfig({ ...taxConfig, igstRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                    className="w-full bg-white border border-gray-200 rounded-lg p-2 text-xs font-bold text-gray-800 focus:outline-none focus:border-saree-gold text-center text-sm"
                  />
                  <p className="text-[9px] text-gray-400 text-center mt-0.5">Inter-state sales (e.g. 5.0%)</p>
                </div>
              </div>
            </div>

            {/* Additional Defaults */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Default Saree HSN Code (Optional)
                </label>
                <input
                  type="text"
                  value={taxConfig.defaultHsn}
                  onChange={(e) => setTaxConfig({ ...taxConfig, defaultHsn: e.target.value.trim() })}
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs font-mono focus:outline-none focus:border-saree-gold"
                  placeholder="e.g. 5007 (Woven fabrics of silk)"
                />
                <p className="text-[10px] text-gray-400 mt-1">Harmonized System of Nomenclature code for textile classification</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Tax Calculation Mode
                </label>
                <select
                  disabled
                  value="inclusive"
                  className="w-full bg-gray-100 border border-gray-200 rounded-lg p-2 text-xs font-bold text-gray-700 cursor-not-allowed"
                >
                  <option value="inclusive">GST Inclusive (Extracted from customer selling price)</option>
                </select>
                <p className="text-[10px] text-emerald-600 font-semibold mt-1">
                  ✓ Selling prices already include tax. The customer is not charged extra on top.
                </p>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-2 border-t border-gray-100">
              <button
                type="submit"
                disabled={saving}
                className="bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-6 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition shadow-sm flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? <Loader size="small" /> : <Save size={16} />}
                <span>Save GST Settings</span>
              </button>
            </div>
          </form>
        </div>

        {/* ========================================================================= */}
        {/* 3. GST TAX LIABILITY REPORT SECTION                                       */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          
          {/* Report Header & Date Filters */}
          <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-col md:flex-row justify-between md:items-center gap-4 bg-[#FAF8F5]">
            <div className="flex items-center gap-2">
              <FileSpreadsheet size={18} className="text-saree-maroon" />
              <div>
                <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                  GST Sales & Liability Report
                </h2>
                <p className="text-[10px] text-gray-500">Calculated from actual completed POS sales and return transactions</p>
              </div>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap gap-1.5 items-center bg-white p-1.5 rounded-lg border border-gray-200 shadow-2xs">
              <button
                type="button"
                onClick={() => { setReportPreset('today'); setStartDate(''); setEndDate(''); }}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                  reportPreset === 'today' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => { setReportPreset('yesterday'); setStartDate(''); setEndDate(''); }}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                  reportPreset === 'yesterday' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => { setReportPreset('week'); setStartDate(''); setEndDate(''); }}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                  reportPreset === 'week' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                This Week
              </button>
              <button
                type="button"
                onClick={() => { setReportPreset('month'); setStartDate(''); setEndDate(''); }}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                  reportPreset === 'month' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                This Month
              </button>

              <div className="h-4 w-px bg-gray-300 mx-1 hidden sm:block" />

              <input
                type="date"
                className="bg-[#FFFDF9] border border-saree-goldLight rounded p-1 text-xs focus:outline-none"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setReportPreset('custom'); }}
              />
              <span className="text-[10px] text-gray-400">to</span>
              <input
                type="date"
                className="bg-[#FFFDF9] border border-saree-goldLight rounded p-1 text-xs focus:outline-none"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setReportPreset('custom'); }}
              />
            </div>
          </div>

          {reportLoading ? (
            <div className="py-16 flex justify-center"><Loader size="medium" /></div>
          ) : (
            <div className="p-5 sm:p-6 space-y-6">
              
              {/* Summary Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                
                {/* Total Sales */}
                <div className="bg-gray-50 border border-gray-200 p-3.5 rounded-xl">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Total Sales</span>
                  <h4 className="text-lg font-bold text-gray-900 mt-1">₹{summary.totalSales.toLocaleString()}</h4>
                  <p className="text-[9px] text-gray-500 mt-0.5">{summary.ordersCount} Counter Bills</p>
                </div>

                {/* Taxable Amount */}
                <div className="bg-blue-50/60 border border-blue-200 p-3.5 rounded-xl">
                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">Taxable Value</span>
                  <h4 className="text-lg font-bold text-blue-900 mt-1">₹{summary.taxableAmount.toLocaleString()}</h4>
                  <p className="text-[9px] text-blue-600 mt-0.5">Net Base Amount</p>
                </div>

                {/* CGST */}
                <div className="bg-gray-50 border border-gray-200 p-3.5 rounded-xl">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">CGST</span>
                  <h4 className="text-lg font-bold text-gray-800 mt-1">₹{summary.cgst.toLocaleString()}</h4>
                  <p className="text-[9px] text-gray-400 mt-0.5">Central GST</p>
                </div>

                {/* SGST */}
                <div className="bg-gray-50 border border-gray-200 p-3.5 rounded-xl">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">SGST</span>
                  <h4 className="text-lg font-bold text-gray-800 mt-1">₹{summary.sgst.toLocaleString()}</h4>
                  <p className="text-[9px] text-gray-400 mt-0.5">State GST</p>
                </div>

                {/* IGST */}
                <div className="bg-gray-50 border border-gray-200 p-3.5 rounded-xl">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">IGST</span>
                  <h4 className="text-lg font-bold text-gray-800 mt-1">₹{summary.igst.toLocaleString()}</h4>
                  <p className="text-[9px] text-gray-400 mt-0.5">Inter-State</p>
                </div>

                {/* Total GST */}
                <div className="bg-saree-cream/60 border border-saree-goldLight p-3.5 rounded-xl">
                  <span className="text-[10px] font-bold text-saree-maroon uppercase tracking-wider block">Total GST</span>
                  <h4 className="text-lg font-bold text-saree-maroon mt-1">₹{summary.totalGst.toLocaleString()}</h4>
                  <p className="text-[9px] text-saree-goldDark font-semibold mt-0.5">Tax Collected (Included)</p>
                </div>
              </div>

              {/* Net Collections Callout */}
              <div className="bg-[#FFFDF9] p-4 rounded-xl border border-saree-goldLight flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-gray-800">Net Customer Collections: </span>
                  <span className="font-extrabold text-saree-maroon text-sm">₹{summary.netCollections.toLocaleString()}</span>
                  {summary.totalRefunds > 0 && (
                    <span className="text-[11px] text-red-600 ml-2">
                      (after ₹{summary.totalRefunds.toLocaleString()} returns/refunds deducted)
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-gray-500 italic">
                  *GST amounts are included in collections and accounted for statutory filing.
                </span>
              </div>

              {/* Recent Bills GST Log Table */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-200 flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-700 uppercase">Recent POS Bills Tax Breakdown</span>
                  <span className="text-[10px] text-gray-400 font-semibold">Showing latest bills in timeframe</span>
                </div>

                {reportData?.orders?.length === 0 ? (
                  <p className="text-center py-10 text-xs text-gray-400 italic">No sales recorded in this date range.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-50 text-[10px] text-gray-500 uppercase font-bold border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-2.5">Date / Time</th>
                          <th className="px-4 py-2.5">Bill Number</th>
                          <th className="px-4 py-2.5">Customer</th>
                          <th className="px-4 py-2.5 text-right">Taxable Value</th>
                          <th className="px-4 py-2.5 text-right">CGST</th>
                          <th className="px-4 py-2.5 text-right">SGST / IGST</th>
                          <th className="px-4 py-2.5 text-right">Total GST</th>
                          <th className="px-4 py-2.5 text-right font-black text-gray-900">Total Payable</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {reportData?.orders?.map((ord) => {
                          const gst = ord.gstDetails || {};
                          return (
                            <tr key={ord._id} className="hover:bg-gray-50/60 font-medium">
                              <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">
                                {formatDate(ord.createdAt)}{' '}
                                <span className="text-[10px] text-gray-400">
                                  {formatTime(ord.createdAt)}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 font-bold font-mono text-gray-900">
                                {ord.orderNumber}
                              </td>
                              <td className="px-4 py-2.5 text-gray-700">
                                {ord.customerName}
                              </td>
                              <td className="px-4 py-2.5 text-right font-medium text-gray-700">
                                ₹{Number(gst.taxableAmount || ord.totalAmount || 0).toFixed(2)}
                              </td>
                              <td className="px-4 py-2.5 text-right text-gray-600">
                                ₹{Number(gst.cgst || 0).toFixed(2)}
                              </td>
                              <td className="px-4 py-2.5 text-right text-gray-600">
                                ₹{Number(gst.taxType === 'INTER_STATE' ? gst.igst : gst.sgst || 0).toFixed(2)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-bold text-saree-maroon">
                                ₹{Number(gst.totalGst || 0).toFixed(2)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-extrabold text-gray-950">
                                ₹{Number(ord.totalAmount || 0).toLocaleString()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* 4. MASTER GST TOGGLE WARNING MODAL                                        */}
        {/* ========================================================================= */}
        {showToggleModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
              <div className="flex items-center gap-3 text-amber-600">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h3 className="font-playfair text-base font-bold text-gray-900">
                    Disable GST Calculations?
                  </h3>
                  <p className="text-[11px] text-gray-500">Please confirm this action</p>
                </div>
              </div>

              <div className="bg-amber-50 p-3.5 rounded-lg border border-amber-200 text-xs text-amber-900 space-y-1.5">
                <p className="font-semibold">
                  GST is currently enabled. Turning it off will stop GST calculations for new bills.
                </p>
                <p className="text-[11px] text-amber-800">
                  • Existing bills and historical sales records will <strong>NOT</strong> be changed.
                </p>
                <p className="text-[11px] text-amber-800">
                  • Product prices and customer payable amounts will continue to work normally.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowToggleModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={toggling}
                  onClick={handleConfirmToggle}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-xs font-bold uppercase transition shadow-sm flex items-center gap-1.5"
                >
                  {toggling ? <Loader size="small" /> : <Power size={14} />}
                  <span>Yes, Disable GST</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  };

  export default POSGstTax;
