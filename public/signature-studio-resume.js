const fileInput = document.getElementById('resumeFile');
const uploadButton = document.getElementById('uploadResumeBtn');
const status = document.getElementById('resumeStatus');
const fieldIds = ['fullName', 'jobTitle', 'email1', 'email2', 'phone', 'website'];
const ignoredLines = /^(?:resume|curriculum vitae|contact(?: information)?|professional profile|professional summary|profile|summary|objective|work experience|experience|education|skills|phone|email|address|references)\s*:?\s*$/i;
let pdfjsLibPromise;
let mammothPromise;

function loadPdfjs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import('/vendor/pdfjs/pdf.mjs').then(pdfjsLib => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.mjs';
      return pdfjsLib;
    });
  }
  return pdfjsLibPromise;
}

function loadMammoth() {
  if (window.mammoth) return Promise.resolve(window.mammoth);
  if (!mammothPromise) {
    mammothPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/vendor/mammoth.browser.min.js';
      script.onload = () => window.mammoth
        ? resolve(window.mammoth)
        : reject(new Error('Could not initialize the DOCX reader.'));
      script.onerror = () => reject(new Error('Could not load the DOCX reader.'));
      document.head.appendChild(script);
    });
  }
  return mammothPromise;
}

function setStatus(message) {
  status.textContent = message;
}

function extractLines(text) {
  return text
    .replace(/\u00a0/g, ' ')
    .split(/\r?\n/)
    .map(line => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function isPersonName(line) {
  const words = line.split(/\s+/);
  return words.length >= 2 &&
    words.length <= 5 &&
    line.length <= 65 &&
    !ignoredLines.test(line) &&
    !/[@\d:/\\]/.test(line) &&
    /^[\p{L}\p{M}][\p{L}\p{M}'’.-]*(?:\s+[\p{L}\p{M}][\p{L}\p{M}'’.-]*){1,4}$/u.test(line);
}

function isPhoneNumber(line) {
  return (line.match(/(?:\+?\d[\d\s().-]{7,}\d)/g) || [])
    .some(value => value.replace(/\D/g, '').length >= 9);
}

function extractResumeFields(text) {
  const lines = extractLines(text);
  const emails = [...new Set(text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [])];
  const phone = (text.match(/(?:\+?\d[\d\s().-]{7,}\d)/g) || [])
    .find(value => value.replace(/\D/g, '').length >= 9);
  const emailDomains = new Set(emails.map(email => email.split('@')[1].toLowerCase()));
  const textWithoutEmails = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, ' ');
  const website = (textWithoutEmails.match(/\b(?:https?:\/\/)?(?:www\.)?[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,}(?:\/[^\s,;]*)?/gi) || [])
    .map(value => value.replace(/[.,;]+$/, ''))
    .find(value => !emailDomains.has(value.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].toLowerCase()));

  const nameIndex = lines.findIndex((line, index) => index < 12 && isPersonName(line));
  const name = nameIndex >= 0 ? lines[nameIndex] : '';
  const jobTitle = nameIndex >= 0
    ? lines.slice(nameIndex + 1, nameIndex + 5).find(line =>
      line.length <= 80 &&
      !ignoredLines.test(line) &&
      !/@|https?:\/\/|www\./i.test(line) &&
      !isPhoneNumber(line)
    ) || ''
    : '';

  return {
    fullName: name,
    jobTitle,
    email1: emails[0] || '',
    email2: emails[1] || '',
    phone: phone ? phone.trim() : '',
    website: website ? website.replace(/^https?:\/\//i, '').replace(/\/$/, '') : ''
  };
}

async function extractPdfText(file) {
  const pdfjsLib = await loadPdfjs();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, enableXfa: false }).promise;
  const pages = [];

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      let line = '';
      let previousY;

      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const y = item.transform[5];
        if (previousY !== undefined && Math.abs(y - previousY) > 2) {
          pages.push(line);
          line = '';
        }
        line += `${line ? ' ' : ''}${item.str.trim()}`;
        if (item.hasEOL) {
          pages.push(line);
          line = '';
        }
        previousY = y;
      }

      if (line) pages.push(line);
      pages.push('');
    }
  } finally {
    await pdf.destroy();
  }

  return pages.join('\n');
}

async function readResume(file) {
  const extension = file.name.split('.').pop().toLowerCase();
  if (extension === 'pdf') return extractPdfText(file);
  if (extension === 'docx') {
    const mammoth = await loadMammoth();
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  }
  if (extension === 'txt') return file.text();
  throw new Error('unsupported-resume-format');
}

function fillFields(fields) {
  let filled = 0;
  for (const id of fieldIds) {
    if (!fields[id]) continue;
    const input = document.getElementById(id);
    input.value = fields[id];
    input.dispatchEvent(new Event('input', { bubbles: true }));
    filled += 1;
  }
  return filled;
}

uploadButton.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;

  setStatus('جارٍ قراءة السيرة الذاتية...');
  uploadButton.disabled = true;

  try {
    const text = await readResume(file);
    const filled = fillFields(extractResumeFields(text));
    setStatus(filled
      ? 'تمت تعبئة الحقول التي أمكن استخراجها. راجع البيانات وأكملها يدويًا قبل حفظ الموظف.'
      : 'لم يتم العثور على بيانات قابلة للاستخراج. أدخل المعلومات يدويًا؛ قد تكون السيرة الذاتية صورة ممسوحة ضوئيًا.');
  } catch (error) {
    console.error('Could not read the uploaded resume.', error);
    setStatus(error.message === 'unsupported-resume-format'
      ? 'نوع الملف غير مدعوم. اختر PDF أو DOCX أو TXT.'
      : 'تعذرت قراءة الملف. راجع السيرة الذاتية وأدخل البيانات يدويًا.');
  } finally {
    uploadButton.disabled = false;
    fileInput.value = '';
  }
});

document.getElementById('newBtn').addEventListener('click', () => {
  setStatus('');
  fileInput.value = '';
});
