import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime } from '../../utils/dateHelper';
import {
  Folder,
  Image as ImageIcon,
  Search,
  Trash2,
  Copy,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  RefreshCw,
  Info,
  Database
} from 'lucide-react';

const AdminMedia = () => {
  const toast = useToast();

  const [folders, setFolders] = useState([]);
  const [currentFolder, setCurrentFolder] = useState('ganesh-sarees');
  const [folderHistory, setFolderHistory] = useState(['ganesh-sarees']);
  const [assets, setAssets] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [cursorHistory, setCursorHistory] = useState([]);
  
  const [search, setSearch] = useState('');
  const [loadingFolders, setLoadingFolders] = useState(true);
  const [loadingAssets, setLoadingAssets] = useState(true);

  // Sync references report states
  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(true);
  const [activeTab, setActiveTab] = useState('explorer'); // 'explorer' | 'report'

  // Detail Modal state
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [deletingAsset, setDeletingAsset] = useState(false);
  const [confirmDeleteData, setConfirmDeleteData] = useState(null); // holds references info if used

  const fetchFolders = async (folderPath) => {
    setLoadingFolders(true);
    try {
      const res = await api.get(`/media/folders?folder=${folderPath}`);
      if (res.data.success) {
        setFolders(res.data.folders);
      }
    } catch (err) {
      console.error('Failed to load subfolders', err);
    } finally {
      setLoadingFolders(false);
    }
  };

  const fetchAssets = async (folderPath, cursor = null, query = '') => {
    setLoadingAssets(true);
    try {
      let url = `/media/assets?folder=${folderPath}`;
      if (cursor) url += `&nextCursor=${cursor}`;
      if (query) url += `&search=${encodeURIComponent(query)}`;

      const res = await api.get(url);
      if (res.data.success) {
        setAssets(res.data.resources);
        setNextCursor(res.data.nextCursor);
      }
    } catch (err) {
      toast.showToast('Failed to load media assets', 'error');
    } finally {
      setLoadingAssets(false);
    }
  };

  const fetchReport = async () => {
    setLoadingReport(true);
    try {
      const res = await api.get('/media/references');
      if (res.data.success) {
        setReport(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch sync report', err);
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    fetchFolders(currentFolder);
    fetchAssets(currentFolder, null, search);
    fetchReport();
  }, [currentFolder]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCursorHistory([]);
    fetchAssets(currentFolder, null, search);
  };

  const navigateToFolder = (subfolder) => {
    const nextPath = subfolder.path;
    setFolderHistory([...folderHistory, nextPath]);
    setCursorHistory([]);
    setSearch('');
    setCurrentFolder(nextPath);
  };

  const navigateBack = () => {
    if (folderHistory.length <= 1) return;
    const updatedHistory = [...folderHistory];
    updatedHistory.pop();
    const prevPath = updatedHistory[updatedHistory.length - 1];
    setFolderHistory(updatedHistory);
    setCursorHistory([]);
    setSearch('');
    setCurrentFolder(prevPath);
  };

  const handleNextPage = () => {
    if (!nextCursor) return;
    setCursorHistory([...cursorHistory, nextCursor]);
    fetchAssets(currentFolder, nextCursor, search);
  };

  const handlePrevPage = () => {
    if (cursorHistory.length === 0) return;
    const updatedHistory = [...cursorHistory];
    updatedHistory.pop();
    const prevCursor = updatedHistory.length > 0 ? updatedHistory[updatedHistory.length - 1] : null;
    setCursorHistory(updatedHistory);
    fetchAssets(currentFolder, prevCursor, search);
  };

  const copyUrlToClipboard = (url) => {
    navigator.clipboard.writeText(url);
    toast.showToast('Secure URL copied to clipboard!', 'success');
  };

  const handleDeleteAsset = async (publicId, force = false) => {
    setDeletingAsset(true);
    try {
      const res = await api.delete('/media/assets', {
        data: { publicId, force }
      });
      if (res.data.success) {
        toast.showToast('Asset deleted successfully from Cloudinary', 'success');
        setSelectedAsset(null);
        setConfirmDeleteData(null);
        // Refresh
        fetchAssets(currentFolder, null, search);
        fetchReport();
      }
    } catch (err) {
      const data = err.response?.data;
      if (data && data.requiresConfirmation) {
        setConfirmDeleteData(data);
      } else {
        toast.showToast(data?.message || 'Failed to delete asset', 'error');
      }
    } finally {
      setDeletingAsset(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800 flex items-center gap-2">
            <ImageIcon className="text-saree-maroon" /> Media & Cloudinary Manager
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Browse Cloudinary directories, view database sync reports, and locate orphaned files.
          </p>
        </div>

        {/* Tab Selection buttons */}
        <div className="flex bg-gray-200/60 p-1 rounded-lg border">
          <button
            onClick={() => setActiveTab('explorer')}
            className={`px-4 py-1.5 text-xs font-bold uppercase rounded-md transition ${
              activeTab === 'explorer' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Media Explorer
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`px-4 py-1.5 text-xs font-bold uppercase rounded-md transition flex items-center gap-1.5 ${
              activeTab === 'report' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Database size={13} /> Sync Report
          </button>
        </div>
      </div>

      {/* SYNC STATS BANNER */}
      {report && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white border border-gray-100 p-4 rounded-xl shadow-sm">
          <div className="text-center space-y-1">
            <span className="text-[10px] text-gray-400 font-bold uppercase">Total Files</span>
            <p className="text-xl font-bold text-gray-800">{report.totalCloudAssetsCount}</p>
          </div>
          <div className="text-center space-y-1 border-l">
            <span className="text-[10px] text-gray-400 font-bold uppercase">Unused Assets</span>
            <p className={`text-xl font-bold ${report.unusedCount > 0 ? 'text-amber-500' : 'text-gray-800'}`}>
              {report.unusedCount}
            </p>
          </div>
          <div className="text-center space-y-1 border-l">
            <span className="text-[10px] text-gray-400 font-bold uppercase">Missing Assets</span>
            <p className={`text-xl font-bold ${report.missingCount > 0 ? 'text-red-500' : 'text-gray-800'}`}>
              {report.missingCount}
            </p>
          </div>
          <div className="text-center space-y-1 border-l flex items-center justify-center">
            <button
              onClick={() => {
                fetchReport();
                fetchAssets(currentFolder, null, search);
              }}
              className="text-[10px] font-bold bg-saree-cream/15 text-saree-gold hover:text-saree-maroon border border-saree-goldLight px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
            >
              <RefreshCw size={12} /> Sync Check
            </button>
          </div>
        </div>
      )}

      {activeTab === 'explorer' ? (
        <div className="space-y-6">
          {/* SEARCH & NAVIGATION BREADCRUMBS */}
          <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            
            {/* Breadcrumb Navigator */}
            <div className="flex items-center gap-1.5 text-xs overflow-x-auto w-full md:w-auto py-1">
              {folderHistory.length > 1 && (
                <button
                  onClick={navigateBack}
                  className="text-saree-maroon hover:underline font-bold mr-2 text-[11px]"
                >
                  &larr; Back
                </button>
              )}
              <span className="text-gray-400 font-bold">Root</span>
              {folderHistory.map((folder, index) => {
                if (index === 0) return null;
                const folderName = folder.split('/').pop();
                return (
                  <React.Fragment key={folder}>
                    <ChevronRight size={12} className="text-gray-400" />
                    <span className="font-bold text-gray-800">{folderName}</span>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Folder query search */}
            <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-auto">
              <div className="relative flex-grow md:w-64">
                <input
                  type="text"
                  placeholder="Search file name / public ID..."
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-saree-gold"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
              <button
                type="submit"
                className="bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition"
              >
                Find
              </button>
            </form>
          </div>

          {/* SUBFOLDERS GRID */}
          {folders.length > 0 && !search.trim() && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Subfolders</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                {folders.map((f) => (
                  <button
                    key={f.path}
                    onClick={() => navigateToFolder(f)}
                    className="bg-white hover:bg-gray-50 border border-gray-150 p-4 rounded-xl flex flex-col items-center justify-center text-center gap-2 group transition"
                  >
                    <Folder className="text-saree-gold group-hover:scale-110 transition-transform" size={28} fill="currentColor" />
                    <span className="text-[11px] font-bold text-gray-700 truncate w-full">{f.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ASSETS GRID */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Images & Files</h3>
            
            {loadingAssets ? (
              <div className="py-20 flex justify-center"><Loader size="large" /></div>
            ) : assets.length === 0 ? (
              <div className="bg-white border rounded-xl p-16 text-center text-gray-400 italic text-xs">
                No media assets found in this folder path.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                {assets.map((asset) => (
                  <div
                    key={asset.public_id}
                    onClick={() => setSelectedAsset(asset)}
                    className="bg-white border border-gray-150 hover:border-saree-goldLight rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow transition relative group"
                  >
                    {/* Unused Badge */}
                    {asset.isUnused && (
                      <span className="absolute top-2 left-2 z-10 bg-amber-500 text-white font-extrabold text-[8px] uppercase px-1.5 py-0.5 rounded border border-amber-400">
                        Unused
                      </span>
                    )}

                    <div className="aspect-[3/4] bg-gray-100 flex items-center justify-center overflow-hidden border-b relative">
                      <img
                        src={asset.secure_url}
                        alt=""
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="text-[10px] text-white font-bold uppercase tracking-wider bg-black/60 px-2 py-1 rounded">
                          View details
                        </span>
                      </div>
                    </div>

                    <div className="p-3 text-left space-y-0.5">
                      <h4 className="font-bold text-[10px] text-gray-800 truncate w-full">
                        {asset.public_id.split('/').pop()}
                      </h4>
                      <p className="text-[9px] text-gray-400 font-semibold uppercase">
                        {asset.format} &bull; {formatBytes(asset.bytes)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {(nextCursor || cursorHistory.length > 0) && (
              <div className="flex justify-center gap-2 pt-4">
                <button
                  onClick={handlePrevPage}
                  disabled={cursorHistory.length === 0}
                  className="px-4 py-2 border rounded-lg bg-white hover:bg-gray-50 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  onClick={handleNextPage}
                  disabled={!nextCursor}
                  className="px-4 py-2 border rounded-lg bg-white hover:bg-gray-50 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* SYNC REFERENCE DETAILS VIEW (PHASE 18 REPORTS) */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left panel: Orphaned assets */}
          <div className="bg-white border p-6 rounded-xl space-y-4">
            <div className="flex gap-2 items-center text-amber-500 font-bold uppercase tracking-wider text-xs border-b pb-3">
              <AlertTriangle size={16} />
              <h3>Unused Cloudinary Files ({report?.unusedAssets?.length || 0})</h3>
            </div>
            <p className="text-[11px] text-gray-400">
              The following assets exist in Cloudinary but are NOT referenced in any catalog database records.
            </p>

            {loadingReport ? (
              <Loader />
            ) : report?.unusedAssets?.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-10 text-center">No unused files detected!</p>
            ) : (
              <div className="divide-y divide-gray-150 max-h-[500px] overflow-y-auto pr-2">
                {report?.unusedAssets?.map((asset) => (
                  <div key={asset.public_id} className="py-2.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={asset.secure_url} className="w-8 h-10 object-cover rounded bg-gray-50 flex-shrink-0" />
                      <div className="min-w-0 text-left">
                        <p className="font-bold text-[10px] text-gray-800 truncate">{asset.public_id}</p>
                        <p className="text-[9px] text-gray-400 uppercase font-semibold">
                          Uploaded: {formatDate(asset.created_at)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedAsset(asset);
                        setActiveTab('explorer');
                      }}
                      className="text-[10px] font-bold text-saree-gold hover:underline"
                    >
                      Inspect
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right panel: Missing database references */}
          <div className="bg-white border p-6 rounded-xl space-y-4">
            <div className="flex gap-2 items-center text-red-500 font-bold uppercase tracking-wider text-xs border-b pb-3">
              <AlertTriangle size={16} />
              <h3>Missing Cloudinary References ({report?.missingReferences?.length || 0})</h3>
            </div>
            <p className="text-[11px] text-gray-400">
              The database references the following Cloudinary public IDs, but they were not found in the storage bucket.
            </p>

            {loadingReport ? (
              <Loader />
            ) : report?.missingReferences?.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-10 text-center">No missing references detected.</p>
            ) : (
              <div className="divide-y divide-gray-150 max-h-[500px] overflow-y-auto pr-2">
                {report?.missingReferences?.map((ref) => (
                  <div key={ref.public_id} className="py-3 text-left space-y-1">
                    <p className="font-bold text-[10px] text-red-500 break-all">ID: {ref.public_id}</p>
                    <div className="space-y-0.5 pl-3 border-l-2 border-red-100">
                      {ref.references.map((r, idx) => (
                        <p key={idx} className="text-[9px] text-gray-500">
                          Used in: <span className="font-semibold text-gray-700">{r.entityType}</span> &bull; {r.entityName}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DETAIL MODAL (INSPECT OVERLAY) */}
      {selectedAsset && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-xs relative">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <Info size={16} className="text-saree-gold" /> Asset Detail Info
              </h3>
              <button
                onClick={() => {
                  setSelectedAsset(null);
                  setConfirmDeleteData(null);
                }}
                className="p-1 hover:bg-gray-150 rounded text-gray-400 hover:text-gray-600 transition"
              >
                &times; Close
              </button>
            </div>

            {/* Content detail layout */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 py-2">
              <div className="sm:col-span-5 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center aspect-[3/4]">
                <img
                  src={selectedAsset.secure_url}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="sm:col-span-7 space-y-3.5 text-left text-[11px] text-gray-600">
                <div>
                  <span className="font-bold text-gray-400 block uppercase text-[9px]">Public ID</span>
                  <span className="font-bold text-gray-800 break-all">{selectedAsset.public_id}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="font-bold text-gray-400 block uppercase text-[9px]">Format</span>
                    <span className="font-semibold text-gray-800 uppercase">{selectedAsset.format}</span>
                  </div>
                  <div>
                    <span className="font-bold text-gray-400 block uppercase text-[9px]">File Size</span>
                    <span className="font-semibold text-gray-800">{formatBytes(selectedAsset.bytes)}</span>
                  </div>
                </div>
                <div>
                  <span className="font-bold text-gray-400 block uppercase text-[9px]">Dimensions</span>
                  <span className="font-semibold text-gray-800">
                    {selectedAsset.width && selectedAsset.height ? `${selectedAsset.width} x ${selectedAsset.height} px` : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-gray-400 block uppercase text-[9px]">Upload Date</span>
                  <span className="font-semibold text-gray-800">
                    {formatDateTime(selectedAsset.created_at, { timeFormat: '12h' })}
                  </span>
                </div>
              </div>
            </div>

            {/* If there is active delete warning details */}
            {confirmDeleteData && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg space-y-2 text-left">
                <p className="font-bold flex items-center gap-1">
                  <AlertTriangle size={15} /> Active DB Reference Warnings!
                </p>
                <p className="text-[10px]">
                  This image is currently in use across the following active catalog database entries. Deleting it will result in broken images.
                </p>
                <div className="space-y-1 pl-3 border-l border-red-300 text-[10px]">
                  {confirmDeleteData.references.map((r, idx) => (
                    <p key={idx}>&bull; {r}</p>
                  ))}
                </div>
              </div>
            )}

            {/* Controls */}
            <div className="border-t pt-4 flex flex-wrap gap-2 justify-end">
              <button
                onClick={() => copyUrlToClipboard(selectedAsset.secure_url)}
                className="px-4 py-2 border rounded-lg bg-white hover:bg-gray-50 font-bold uppercase tracking-wider flex items-center gap-1.5 text-gray-600 transition"
              >
                <Copy size={13} /> Copy Link
              </button>
              <a
                href={selectedAsset.secure_url}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 border rounded-lg bg-white hover:bg-gray-50 font-bold uppercase tracking-wider flex items-center gap-1.5 text-gray-600 transition"
              >
                <ExternalLink size={13} /> View File
              </a>
              <button
                onClick={() => handleDeleteAsset(selectedAsset.public_id, !!confirmDeleteData)}
                disabled={deletingAsset}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold uppercase tracking-wider flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Trash2 size={13} /> {confirmDeleteData ? 'Force Delete Anyway' : 'Delete File'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMedia;
