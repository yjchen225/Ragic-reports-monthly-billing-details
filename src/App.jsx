import React, { useState, useEffect, useRef } from 'react';
import { Upload, FileText, Printer, AlertCircle, Trash2, FileSpreadsheet, Download } from 'lucide-react';

// --- Script Loader Hook (動態載入 Excel 解析核心) ---
const useScript = (src) => {
  const [status, setStatus] = useState(src ? "loading" : "idle");
  useEffect(() => {
    if (!src) {
      setStatus("idle");
      return;
    }
    let script = document.querySelector(`script[src="${src}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.setAttribute("data-status", "loading");
      document.body.appendChild(script);
      const setAttributeFromEvent = (event) => {
        script.setAttribute("data-status", event.type === "load" ? "ready" : "error");
        setStatus(event.type === "load" ? "ready" : "error");
      };
      script.addEventListener("load", setAttributeFromEvent);
      script.addEventListener("error", setAttributeFromEvent);
    } else {
      setStatus(script.getAttribute("data-status"));
    }
  }, [src]);
  return status;
};

// --- 工具函數 ---
const formatCurrency = (num) => {
  if (num === null || num === undefined || isNaN(num)) return '0';
  return new Intl.NumberFormat('en-US').format(num);
};

// --- 元件: 檔案上傳區 ---
const FileUploadZone = ({ title, file, onFileChange, requiredColumns, error }) => {
  const inputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileChange(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="mb-6">
      <label className="block text-sm font-medium text-slate-700 mb-2">{title}</label>
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer group
          ${error ? 'border-red-300 bg-red-50' : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50'}
          ${file ? 'bg-green-50 border-green-500' : 'bg-white'}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          type="file"
          accept=".xlsx, .xls"
          className="hidden"
          ref={inputRef}
          onChange={(e) => e.target.files && onFileChange(e.target.files[0])}
        />
        {file ? (
          <div className="flex items-center justify-center gap-2 text-green-700">
            <FileSpreadsheet size={24} />
            <span className="font-medium text-lg">{file.name}</span>
            <button 
              onClick={(e) => { e.stopPropagation(); onFileChange(null); }}
              className="ml-2 p-1 hover:bg-red-100 rounded-full text-red-500 transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ) : (
          <div className="text-slate-500 group-hover:text-blue-600 transition-colors">
            <Upload className="mx-auto h-10 w-10 mb-3 opacity-50" />
            <p className="text-base font-medium">點擊或拖曳 Excel 檔案至此</p>
            <p className="text-xs mt-2 text-slate-400">支援 .xlsx, .xls</p>
          </div>
        )}
      </div>
      {error && (
        <div className="mt-2 text-sm text-red-600 flex items-center gap-1 animate-pulse">
          <AlertCircle size={14} />
          {error}
        </div>
      )}
      <div className="mt-1 text-xs text-slate-400">
        必要欄位: {requiredColumns.join(', ')}
      </div>
    </div>
  );
};

// --- 元件: 報表表格 ---
const ReportTable = ({ headers, data, type }) => {
  // 欄寬分配邏輯
  const getColWidth = (headerName) => {
    if (headerName.includes('單號')) return 'w-36'; // 銷貨單編號、退換貨單號
    if (headerName === '單價') return 'w-20';
    if (headerName === '數量') return 'w-16';
    if (headerName === '贈品') return 'w-12';
    if (headerName === '小計') return 'w-24';
    return ''; // 商品名稱不設寬度，讓它自動填滿
  };

  return (
    <div className="mb-4">
      <table className="w-full text-xs border-collapse border border-slate-300 table-fixed">
        <thead className="bg-slate-100 print:bg-slate-100">
          <tr>
            {headers.map((h, i) => (
              <th 
                key={i} 
                className={`border border-slate-300 px-2 py-1.5 text-left font-bold text-slate-700 ${getColWidth(h)}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => {
            // 視覺合併邏輯：若單號與上一筆相同，則不顯示
            const idKey = type === 'sales' ? '銷貨單編號' : '退換貨單號';
            const showId = idx === 0 || row[idKey] !== data[idx - 1][idKey];
            
            return (
              <tr key={idx} className="break-inside-avoid hover:bg-slate-50">
                <td className="border border-slate-300 px-2 py-1.5 align-top font-mono text-slate-600 break-words">
                  {showId ? row[idKey] : ''}
                </td>
                <td className="border border-slate-300 px-2 py-1.5">{row['商品名稱']}</td>
                <td className="border border-slate-300 px-2 py-1.5 text-right">{formatCurrency(row['折抵後單價'])}</td>
                <td className="border border-slate-300 px-2 py-1.5 text-right font-medium">
                    {formatCurrency(type === 'sales' ? row['出貨數量'] : row['申請退換貨數量'])}
                </td>
                {type === 'sales' && (
                  <td className="border border-slate-300 px-2 py-1.5 text-center align-middle">
                    {(row['是否為贈品'] === 'Y' || row['是否為贈品'] === true || row['是否為贈品'] === '是') && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200 text-[10px] font-bold">
                        是
                      </span>
                    )}
                  </td>
                )}
                <td className="border border-slate-300 px-2 py-1.5 text-right">
                    {formatCurrency(type === 'sales' ? row['金額小計'] : row['申請退換貨金額小計'])}
                </td>
              </tr>
            );
          })}
          {/* 小計列 */}
          <tr className="bg-slate-50 font-bold break-inside-avoid">
            <td colSpan={type === 'sales' ? 5 : 4} className="border border-slate-300 px-2 py-1.5 text-right text-slate-600">
              {type === 'sales' ? '銷貨總金額' : '退換貨總金額'}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right text-slate-800">
              {formatCurrency(data.reduce((acc, curr) => acc + (Number(type === 'sales' ? curr['金額小計'] : curr['申請退換貨金額小計']) || 0), 0))}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

// --- 主應用程式 ---
export default function App() {
  // 載入 SheetJS
  const xlsxStatus = useScript("https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js");

  // State
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [fileSales, setFileSales] = useState(null);
  const [fileReturns, setFileReturns] = useState(null);
  
  const [errorSales, setErrorSales] = useState('');
  const [errorReturns, setErrorReturns] = useState('');
  const [generalError, setGeneralError] = useState('');
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [reportData, setReportData] = useState(null);

  // 定義必要欄位
  const SALES_COLS = ["客戶編號", "客戶姓名", "總公司名稱", "銷貨單編號", "商品名稱", "折抵後單價", "出貨數量", "是否為贈品", "金額小計"];
  const RETURN_COLS = ["客戶編號", "客戶姓名", "總公司名稱", "退換貨單號", "商品名稱", "折抵後單價", "申請退換貨數量", "申請退換貨金額小計"];

  // 重置功能
  const handleReset = () => {
    if (window.confirm('確定要清除所有資料並重置嗎？')) {
      setStartDate('');
      setEndDate('');
      setFileSales(null);
      setFileReturns(null);
      setReportData(null);
      setErrorSales('');
      setErrorReturns('');
      setGeneralError('');
    }
  };

  // Excel 解析函數
  const parseExcel = (file, requiredCols) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          if (!window.XLSX) {
            reject("Excel 解析核心尚未載入，請稍後再試");
            return;
          }
          
          const data = new Uint8Array(e.target.result);
          const workbook = window.XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = window.XLSX.utils.sheet_to_json(worksheet, { defval: "" });

          if (jsonData.length === 0) {
            resolve({ valid: true, data: [] });
            return;
          }

          // 檢查欄位
          const fileCols = Object.keys(jsonData[0]).map(k => k.trim());
          const missingCols = requiredCols.filter(col => !fileCols.includes(col));

          if (missingCols.length > 0) {
            reject(`缺少必要欄位: ${missingCols.join(', ')}`);
          } else {
            resolve({ valid: true, data: jsonData });
          }
        } catch (err) {
          console.error(err);
          reject("檔案解析失敗，請確認格式是否正確");
        }
      };
      reader.readAsArrayBuffer(file);
    });
  };

  // 產生報表主邏輯
  const handleGenerateReport = async () => {
    if (xlsxStatus !== "ready") {
      setGeneralError("系統初始化中，請稍候...");
      return;
    }

    setIsProcessing(true);
    setGeneralError('');
    setErrorSales('');
    setErrorReturns('');

    if (!startDate || !endDate) {
      setGeneralError('請輸入完整的日期區間');
      setIsProcessing(false);
      return;
    }
    if (!fileSales) {
      setErrorSales('請上傳銷貨明細');
      setIsProcessing(false);
      return;
    }
    if (!fileReturns) {
       setErrorReturns('請上傳退換貨明細 (若無退貨請上傳包含標頭的空 Excel)');
       setIsProcessing(false);
       return;
    }

    try {
      // 1. 解析檔案
      const salesResult = await parseExcel(fileSales, SALES_COLS).catch(e => { setErrorSales(e); throw e; });
      const returnResult = await parseExcel(fileReturns, RETURN_COLS).catch(e => { setErrorReturns(e); throw e; });

      const rawSales = salesResult.data;
      const rawReturns = returnResult.data;

      // 2. 驗證總公司名稱一致性
      const allRows = [...rawSales, ...rawReturns];
      let companyName = "測試總公司"; // 預設值 (若檔案全空)
      
      if (allRows.length > 0) {
        // 尋找第一個有值的總公司名稱
        const firstRowWithCompany = allRows.find(row => row['總公司名稱']);
        if (firstRowWithCompany) {
          companyName = firstRowWithCompany['總公司名稱'];
          
          const inconsistent = allRows.some(row => row['總公司名稱'] && row['總公司名稱'] !== companyName);
          if (inconsistent) {
            setGeneralError('資料中包含不一致的總公司名稱，請檢查資料後重新上傳。');
            setIsProcessing(false);
            return;
          }
        }
      }

      // 3. 資料處理
      // 收集所有客戶 ID (包含只有退貨沒有銷貨的孤兒資料)
      const customerIds = new Set();
      rawSales.forEach(r => r['客戶編號'] && customerIds.add(String(r['客戶編號']).trim()));
      rawReturns.forEach(r => r['客戶編號'] && customerIds.add(String(r['客戶編號']).trim()));

      const processedCustomers = Array.from(customerIds).map(custId => {
        const custSales = rawSales.filter(r => String(r['客戶編號']).trim() === custId);
        const custReturns = rawReturns.filter(r => String(r['客戶編號']).trim() === custId);

        // 取得客戶名稱 (優先從銷貨單取，若無則從退貨單取)
        const infoSource = custSales.length > 0 ? custSales[0] : custReturns[0];
        const custName = infoSource['客戶姓名'] || '未知客戶';

        // 排序銷貨單: SO-yyyymmdd-xxxx
        custSales.sort((a, b) => {
            const idA = a['銷貨單編號'] || '';
            const idB = b['銷貨單編號'] || '';
            return idA.localeCompare(idB);
        });

        // 排序退貨單: RMA-yyyymmdd-xxx
        custReturns.sort((a, b) => {
            const idA = a['退換貨單號'] || '';
            const idB = b['退換貨單號'] || '';
            return idA.localeCompare(idB);
        });

        const salesTotal = custSales.reduce((sum, r) => sum + (Number(r['金額小計']) || 0), 0);
        const returnTotal = custReturns.reduce((sum, r) => sum + (Number(r['申請退換貨金額小計']) || 0), 0);
        const netTotal = salesTotal - returnTotal;

        return {
          id: custId,
          name: custName,
          sales: custSales,
          returns: custReturns,
          salesTotal,
          returnTotal,
          netTotal
        };
      });

      // 客戶排序: 依據編號數字部分
      processedCustomers.sort((a, b) => {
        const numA = parseInt(a.id.replace(/\D/g, ''), 10) || 0;
        const numB = parseInt(b.id.replace(/\D/g, ''), 10) || 0;
        return numA - numB;
      });

      // 計算總金額
      const grandTotal = processedCustomers.reduce((sum, c) => sum + c.netTotal, 0);

      // 時間格式
      const now = new Date();
      const timeString = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      setReportData({
        header: {
          startDate,
          endDate,
          companyName,
          generatedTime: timeString
        },
        customers: processedCustomers,
        grandTotal
      });

    } catch (e) {
      if (typeof e !== 'string') console.error(e);
      // 錯誤已在 catch 區塊處理
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTemplate = () => {
    alert("此為示意按鈕：在正式環境中，此處可連結至範例 Excel 檔案下載。");
  };

  // --- 畫面渲染：列印樣式注入 ---
  // 使用 React Portal 或單純的 style tag 來注入 print styles
  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
      @media print {
        @page { margin: 10mm; size: A4 portrait; }
        body { -webkit-print-color-adjust: exact; background-color: white !important; }
        .no-print { display: none !important; }
        .print-shadow-none { shadow: none !important; box-shadow: none !important; }
      }
      .break-inside-avoid { page-break-inside: avoid; break-inside: avoid; }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  if (reportData) {
    // --- 預覽與報表模式 ---
    return (
      <div className="min-h-screen bg-slate-100 p-8 print:p-0 print:bg-white font-sans text-slate-900">
        {/* 工具列 (列印時隱藏) */}
        <div className="max-w-[210mm] mx-auto mb-6 flex justify-between items-center no-print bg-white p-4 rounded-lg shadow-sm">
            <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <FileText className="text-blue-600" />
              報表預覽
            </h1>
            <div className="space-x-4 flex">
                <button 
                    onClick={handleReset}
                    className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 flex items-center gap-2 transition-colors"
                >
                    <Trash2 size={18} />
                    清除重置
                </button>
                <button 
                    onClick={handlePrint}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors"
                >
                    <Printer size={18} />
                    列印 / 存為 PDF
                </button>
            </div>
        </div>

        {/* 報表紙張 - A4 */}
        <div className="max-w-[210mm] min-h-[297mm] print:h-auto mx-auto bg-white shadow-2xl p-[20mm] print:shadow-none print:w-full print:p-0 box-border print-shadow-none">
          
          {/* 1. 表頭 (已修改：兩列式呈現) */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold mb-6 text-center tracking-wide">
              月結請款單 - 明細表
            </h1>
            
            <div className="border-t-4 border-b-4 border-slate-800 py-3">
              {/* 第一列：日期區間與製表時間 */}
              <div className="flex justify-between items-end mb-2">
                <div className="text-left">
                  <span className="font-bold text-slate-600 text-xs mr-2 block mb-0.5 uppercase tracking-wider">日期區間</span>
                  <span className="font-medium text-lg leading-none">{reportData.header.startDate} ~ {reportData.header.endDate}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-600 text-xs mr-2 block mb-0.5 uppercase tracking-wider">製表時間</span>
                  <span className="font-medium leading-none">{reportData.header.generatedTime}</span>
                </div>
              </div>
              {/* 第二列：總公司名稱 */}
              <div className="text-left mt-3 pt-3 border-t border-slate-200">
                 <span className="font-bold text-slate-600 text-xs block mb-0.5 uppercase tracking-wider">總公司名稱</span>
                 <span className="font-bold text-xl leading-none">{reportData.header.companyName}</span>
              </div>
            </div>
          </div>

          {/* 2. 客戶資料區塊 */}
          <div className="space-y-10">
             {reportData.customers.map((cust) => (
               <div key={cust.id} className="mb-10">
                 {/* 客戶標題 */}
                 <div className="flex items-baseline gap-4 mb-3 border-b-2 border-slate-800 pb-2">
                    <h2 className="text-xl font-bold text-slate-900">{cust.name}</h2>
                    <span className="text-sm text-slate-500 font-mono bg-slate-100 px-2 py-0.5 rounded">客戶編號: {cust.id}</span>
                 </div>

                 {/* 銷貨表格 (已修改 headers) */}
                 <div className="mb-4">
                   <div className="flex items-center gap-2 mb-2">
                      <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                      <h3 className="text-sm font-bold text-slate-700">銷貨商品明細</h3>
                   </div>
                   <ReportTable 
                      headers={['銷貨單編號','商品名稱','單價','數量','贈品','小計']}
                      data={cust.sales}
                      type="sales"
                   />
                 </div>

                 {/* 退貨表格 (已修改 headers) */}
                 <div className="mb-2">
                   <div className="flex items-center gap-2 mb-2">
                      <div className="w-1 h-4 bg-red-500 rounded-full"></div>
                      <h3 className="text-sm font-bold text-slate-700">退換貨明細</h3>
                   </div>
                   {cust.returns.length > 0 ? (
                     <ReportTable 
                        headers={['退換貨單號','商品名稱','單價','數量','小計']}
                        data={cust.returns}
                        type="return"
                     />
                   ) : (
                     <div className="text-sm text-slate-400 italic mb-4 border border-dashed border-slate-200 p-3 text-center bg-slate-50 rounded">
                       本期無退換貨紀錄
                     </div>
                   )}
                 </div>

                 {/* 客戶小計列 */}
                 <div className="flex justify-end mt-4 mb-8">
                   <div className="bg-slate-50 border border-slate-200 px-6 py-3 rounded-lg min-w-[320px] flex justify-between items-center print:border-slate-800 shadow-sm">
                     <span className="font-bold text-slate-700">{cust.name} 本期請款金額</span>
                     <span className="font-bold text-2xl text-slate-900">NT$ {formatCurrency(cust.netTotal)}</span>
                   </div>
                 </div>
               </div>
             ))}
          </div>

          {/* 3. 總計 Footer */}
          <div className="mt-16 pt-8 border-t-4 border-slate-900 break-inside-avoid">
             <div className="flex justify-between items-end">
                <span className="text-xl font-bold text-slate-600">本期月結請款單總金額</span>
                <div className="text-right">
                  <span className="text-5xl font-extrabold text-slate-900 block">
                     NT$ {formatCurrency(reportData.grandTotal)}
                  </span>
                  <span className="text-xs text-slate-400 mt-1 block">CONFIDENTIAL DOCUMENT</span>
                </div>
             </div>
          </div>

        </div>
      </div>
    );
  }

  // --- 輸入模式 ---
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-xl p-10 border border-slate-100">
        
        {/* 標題區 */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-50 mb-4 text-blue-600">
            <FileText className="h-10 w-10" />
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            月結請款單生成器
          </h1>
          <p className="mt-3 text-base text-slate-500 max-w-md mx-auto">
            安全、快速、無伺服器。<br/>
            所有運算皆在您的瀏覽器中完成，確保財務資料安全。
          </p>
        </div>

        <div className="space-y-10">
          {/* 日期選擇 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
               <label className="block text-sm font-bold text-slate-700 mb-2">1. 報表開始日期</label>
               <input 
                 type="date" 
                 value={startDate}
                 onChange={(e) => setStartDate(e.target.value)}
                 className="block w-full rounded-md border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2.5 border bg-white"
               />
             </div>
             <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
               <label className="block text-sm font-bold text-slate-700 mb-2">2. 報表結束日期</label>
               <input 
                 type="date" 
                 value={endDate}
                 onChange={(e) => setEndDate(e.target.value)}
                 className="block w-full rounded-md border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2.5 border bg-white"
               />
             </div>
          </div>

          {/* 檔案上傳區 */}
          <div className="space-y-6">
            <FileUploadZone 
              title="3. 上傳銷貨單商品明細 (.xlsx)"
              file={fileSales}
              onFileChange={setFileSales}
              requiredColumns={SALES_COLS}
              error={errorSales}
            />
            <FileUploadZone 
              title="4. 上傳退換貨明細 (.xlsx)"
              file={fileReturns}
              onFileChange={setFileReturns}
              requiredColumns={RETURN_COLS}
              error={errorReturns}
            />
            
            <div className="text-right">
                <button onClick={handleDownloadTemplate} className="text-xs text-blue-500 hover:text-blue-700 underline flex items-center justify-end gap-1 ml-auto">
                    <Download size={12} />
                    下載範例 Excel 格式
                </button>
            </div>
          </div>

          {/* 全域錯誤訊息 */}
          {generalError && (
             <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-md animate-bounce-short">
               <div className="flex">
                 <div className="flex-shrink-0">
                   <AlertCircle className="h-5 w-5 text-red-400" aria-hidden="true" />
                 </div>
                 <div className="ml-3">
                   <p className="text-sm text-red-700 font-bold">{generalError}</p>
                 </div>
               </div>
             </div>
          )}

          {/* 執行按鈕 */}
          <div className="pt-2">
            <button
              onClick={handleGenerateReport}
              disabled={isProcessing || xlsxStatus !== "ready"}
              className={`w-full flex justify-center items-center gap-2 py-4 px-4 border border-transparent rounded-xl shadow-lg text-lg font-bold text-white 
                ${isProcessing || xlsxStatus !== "ready" ? 'bg-slate-400 cursor-not-allowed' : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transform hover:-translate-y-0.5 transition-all'}
                `}
            >
              {isProcessing ? '資料處理中...' : (xlsxStatus !== "ready" ? "載入解析核心中..." : '開始生成報表')}
            </button>
          </div>
        </div>
      </div>
      
      {/* 頁尾 */}
      <footer className="mt-12 text-center text-xs text-slate-400 pb-8">
         &copy; 2024 Billing Report System v1.0 | Pure Frontend Secure Processing
      </footer>
    </div>
  );
}