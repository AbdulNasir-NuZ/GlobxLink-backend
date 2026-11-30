(() => {
  const languages = ['en', 'ar', 'fr', 'tr'];
  const messages = {
    'GlobxLink & MedicallyPlus | استوديو توقيع الموظفين': {
      en: 'GlobxLink & MedicallyPlus | Employee Signature Studio',
      ar: 'GlobxLink & MedicallyPlus | استوديو توقيع الموظفين',
      fr: 'GlobxLink & MedicallyPlus | Studio de signatures',
      tr: 'GlobxLink & MedicallyPlus | E-posta İmza Stüdyosu'
    },
    'منشئ التوقيع الإلكتروني': {
      en: 'Email Signature Studio',
      fr: 'Studio de signature e-mail',
      tr: 'E-posta İmza Stüdyosu'
    },
    'Employee Signature Studio': {
      en: 'Create and manage employee signatures',
      ar: 'تصميم وإدارة تواقيع الموظفين',
      fr: 'Créer et gérer les signatures des employés',
      tr: 'Çalışan imzalarını tasarlayın ve yönetin'
    },
    'يعمل بالكامل على جهازك · لا حاجة إلى إنترنت': {
      en: 'Runs entirely on your device · No internet required',
      fr: 'Fonctionne entièrement sur votre appareil · Internet non requis',
      tr: 'Tamamen cihazınızda çalışır · İnternet gerekmez'
    },
    'اختر اللغة': {
      en: 'Choose language',
      fr: 'Choisir la langue',
      tr: 'Dil seçin'
    },
    'اختر البراند': {
      en: 'Choose brand',
      fr: 'Choisir une marque',
      tr: 'Marka seçin'
    },
    'الشركة': {
      en: 'Company',
      fr: 'Entreprise',
      tr: 'Şirket'
    },
    'اختر الشركة لإنشاء تواقيع موظفيها': {
      en: 'Choose a company to create employee signatures',
      fr: 'Choisissez une entreprise pour créer les signatures de ses employés',
      tr: 'Çalışan imzaları oluşturmak için bir şirket seçin'
    },
    'قوالب مستقلة لكل براند': {
      en: 'Separate templates for each brand',
      fr: 'Modèles distincts pour chaque marque',
      tr: 'Her marka için ayrı şablonlar'
    },
    'بيانات الموظف': {
      en: 'Employee details',
      fr: 'Informations sur l’employé',
      tr: 'Çalışan bilgileri'
    },
    'غيّر أي حقل وشاهد النتيجة مباشرة. يمكنك حفظ عدة موظفين وإعادة تصدير صورهم لاحقًا على نفس الجهاز.': {
      en: 'Edit any field and see the result instantly. Save multiple employees and export their signatures again later on this device.',
      fr: 'Modifiez un champ et voyez le résultat instantanément. Enregistrez plusieurs employés et réexportez leurs signatures plus tard sur cet appareil.',
      tr: 'Herhangi bir alanı değiştirin ve sonucu anında görün. Birden fazla çalışanı kaydedin ve imzalarını daha sonra bu cihazda yeniden dışa aktarın.'
    },
    'صورة الموظف': {
      en: 'Employee photo',
      fr: 'Photo de l’employé',
      tr: 'Çalışan fotoğrafı'
    },
    'PNG أو JPG أو WebP': {
      en: 'PNG, JPG or WebP',
      fr: 'PNG, JPG ou WebP',
      tr: 'PNG, JPG veya WebP'
    },
    'الصورة الشخصية': {
      en: 'Profile photo',
      fr: 'Photo de profil',
      tr: 'Profil fotoğrafı'
    },
    'سيتم قصها تلقائيًا بشكل دائري': {
      en: 'It will be cropped to a circle automatically',
      fr: 'Elle sera automatiquement recadrée en cercle',
      tr: 'Otomatik olarak daire şeklinde kırpılır'
    },
    'استبدال الصورة': {
      en: 'Replace photo',
      fr: 'Remplacer la photo',
      tr: 'Fotoğrafı değiştir'
    },
    'إزالة': {
      en: 'Remove',
      fr: 'Supprimer',
      tr: 'Kaldır'
    },
    'إزالة الصورة': {
      en: 'Remove photo',
      fr: 'Supprimer la photo',
      tr: 'Fotoğrafı kaldır'
    },
    'التكبير': {
      en: 'Zoom',
      fr: 'Zoom',
      tr: 'Yakınlaştırma'
    },
    'أفقيًا': {
      en: 'Horizontal',
      fr: 'Horizontal',
      tr: 'Yatay'
    },
    'عموديًا': {
      en: 'Vertical',
      fr: 'Vertical',
      tr: 'Dikey'
    },
    'يمكنك أيضًا تحريك الصورة مباشرة بالماوس من داخل المعاينة أو من داخل دائرة الصورة، مع نطاق تحكم موسّع حتى ±160 أفقيًا وعموديًا.': {
      en: 'You can also drag the photo in the preview or within its circle, with an expanded adjustment range of up to ±160 horizontally and vertically.',
      fr: 'Vous pouvez aussi faire glisser la photo dans l’aperçu ou dans son cercle, avec une plage de réglage étendue jusqu’à ±160 horizontalement et verticalement.',
      tr: 'Fotoğrafı önizlemede veya dairesinin içinde sürükleyebilirsiniz; yatay ve dikey ayar aralığı ±160’a kadar genişletilmiştir.'
    },
    'الاسم الكامل (بالإنجليزية)': {
      en: 'Full name (in English)',
      fr: 'Nom complet (en anglais)',
      tr: 'Ad soyad (İngilizce)'
    },
    'المسمى الوظيفي': {
      en: 'Job title',
      fr: 'Intitulé du poste',
      tr: 'İş unvanı'
    },
    'البريد الإلكتروني الأساسي': {
      en: 'Primary email',
      fr: 'E-mail principal',
      tr: 'Birincil e-posta'
    },
    'البريد الإلكتروني الثاني (اختياري)': {
      en: 'Secondary email (optional)',
      fr: 'E-mail secondaire (facultatif)',
      tr: 'İkincil e-posta (isteğe bağlı)'
    },
    'رقم الهاتف': {
      en: 'Phone number',
      fr: 'Téléphone',
      tr: 'Telefon numarası'
    },
    'الموقع الإلكتروني': {
      en: 'Website',
      fr: 'Site web',
      tr: 'Web sitesi'
    },
    'خيارات التصميم': {
      en: 'Design options',
      fr: 'Options de design',
      tr: 'Tasarım seçenekleri'
    },
    'إنشاء ملف الموظف من السيرة الذاتية': {
      en: 'Create an employee profile from a resume',
      ar: 'إنشاء ملف الموظف من السيرة الذاتية',
      fr: 'Créer un profil employé à partir d’un CV',
      tr: 'Özgeçmişten çalışan profili oluşturun'
    },
    'اضغط «موظف جديد» لبدء ملف فارغ، أو أدخل البيانات يدويًا. ارفع PDF أو Word (.docx) أو TXT لتعبئة الحقول نفسها، ثم راجعها قبل الحفظ.': {
      en: 'Select “New employee” to start a blank profile, or enter details manually. Upload a PDF, Word (.docx), or TXT file to fill the same fields, then review them before saving.',
      ar: 'اضغط «موظف جديد» لبدء ملف فارغ، أو أدخل البيانات يدويًا. ارفع PDF أو Word (.docx) أو TXT لتعبئة الحقول نفسها، ثم راجعها قبل الحفظ.',
      fr: 'Choisissez « Nouvel employé » pour créer un profil vierge, ou saisissez les informations manuellement. Importez un fichier PDF, Word (.docx) ou TXT pour remplir les mêmes champs, puis vérifiez-les avant l’enregistrement.',
      tr: 'Boş bir profil başlatmak için “Yeni çalışan”ı seçin veya bilgileri elle girin. Aynı alanları doldurmak için PDF, Word (.docx) ya da TXT yükleyin; kaydetmeden önce kontrol edin.'
    },
    'رفع السيرة الذاتية': {
      en: 'Upload resume',
      ar: 'رفع السيرة الذاتية',
      fr: 'Importer un CV',
      tr: 'Özgeçmiş yükle'
    },
    'جارٍ قراءة السيرة الذاتية...': {
      en: 'Reading resume...',
      ar: 'جارٍ قراءة السيرة الذاتية...',
      fr: 'Lecture du CV...',
      tr: 'Özgeçmiş okunuyor...'
    },
    'تمت تعبئة الحقول التي أمكن استخراجها. راجع البيانات وأكملها يدويًا قبل حفظ الموظف.': {
      en: 'Available fields were filled. Review and complete the details before saving the employee.',
      ar: 'تمت تعبئة الحقول التي أمكن استخراجها. راجع البيانات وأكملها يدويًا قبل حفظ الموظف.',
      fr: 'Les champs détectés ont été remplis. Vérifiez et complétez les informations avant d’enregistrer l’employé.',
      tr: 'Bulunan alanlar dolduruldu. Çalışanı kaydetmeden önce bilgileri kontrol edip tamamlayın.'
    },
    'لم يتم العثور على بيانات قابلة للاستخراج. أدخل المعلومات يدويًا؛ قد تكون السيرة الذاتية صورة ممسوحة ضوئيًا.': {
      en: 'No readable details were found. Enter the information manually; the resume may be a scanned image.',
      ar: 'لم يتم العثور على بيانات قابلة للاستخراج. أدخل المعلومات يدويًا؛ قد تكون السيرة الذاتية صورة ممسوحة ضوئيًا.',
      fr: 'Aucune information lisible n’a été trouvée. Saisissez les informations manuellement ; le CV est peut-être une image numérisée.',
      tr: 'Okunabilir bilgi bulunamadı. Bilgileri elle girin; özgeçmiş taranmış bir görsel olabilir.'
    },
    'نوع الملف غير مدعوم. اختر PDF أو DOCX أو TXT.': {
      en: 'Unsupported file type. Choose PDF, DOCX, or TXT.',
      ar: 'نوع الملف غير مدعوم. اختر PDF أو DOCX أو TXT.',
      fr: 'Type de fichier non pris en charge. Choisissez PDF, DOCX ou TXT.',
      tr: 'Desteklenmeyen dosya türü. PDF, DOCX veya TXT seçin.'
    },
    'تعذرت قراءة الملف. راجع السيرة الذاتية وأدخل البيانات يدويًا.': {
      en: 'Could not read the file. Check the resume and enter the details manually.',
      ar: 'تعذرت قراءة الملف. راجع السيرة الذاتية وأدخل البيانات يدويًا.',
      fr: 'Impossible de lire le fichier. Vérifiez le CV et saisissez les informations manuellement.',
      tr: 'Dosya okunamadı. Özgeçmişi kontrol edip bilgileri elle girin.'
    },
    'تُطبّق عند التصدير': {
      en: 'Applied when exported',
      fr: 'Appliquées lors de l’exportation',
      tr: 'Dışa aktarılırken uygulanır'
    },
    'خلفية PNG شفافة': {
      en: 'Transparent PNG background',
      fr: 'Arrière-plan PNG transparent',
      tr: 'Şeffaf PNG arka planı'
    },
    'دقة التصدير': {
      en: 'Export resolution',
      fr: 'Résolution d’exportation',
      tr: 'Dışa aktarma çözünürlüğü'
    },
    'عالية — 1600 × 640 بكسل': {
      en: 'High — 1600 × 640 pixels',
      fr: 'Élevée — 1600 × 640 pixels',
      tr: 'Yüksek — 1600 × 640 piksel'
    },
    'فائقة — 3200 × 1280 بكسل': {
      en: 'Ultra — 3200 × 1280 pixels',
      fr: 'Ultra — 3200 × 1280 pixels',
      tr: 'Çok yüksek — 3200 × 1280 piksel'
    },
    'شعار البراند (PNG / SVG؛ يسري على التواقيع الجديدة)': {
      en: 'Brand logo (PNG / SVG; applies to new signatures)',
      fr: 'Logo de marque (PNG / SVG ; pour les nouvelles signatures)',
      tr: 'Marka logosu (PNG / SVG; yeni imzalara uygulanır)'
    },
    'رفع شعار': {
      en: 'Upload logo',
      fr: 'Importer un logo',
      tr: 'Logo yükle'
    },
    'الأصلي': {
      en: 'Restore default',
      fr: 'Rétablir le logo par défaut',
      tr: 'Varsayılanı geri yükle'
    },
    'تصدير PNG': {
      en: 'Export PNG',
      fr: 'Exporter en PNG',
      tr: 'PNG olarak dışa aktar'
    },
    'تصدير SVG': {
      en: 'Export SVG',
      fr: 'Exporter en SVG',
      tr: 'SVG olarak dışa aktar'
    },
    'حفظ الموظف': {
      en: 'Save employee',
      fr: 'Enregistrer l’employé',
      tr: 'Çalışanı kaydet'
    },
    'موظف جديد': {
      en: 'New employee',
      fr: 'Nouvel employé',
      tr: 'Yeni çalışan'
    },
    'المعاينة المباشرة': {
      en: 'Live preview',
      fr: 'Aperçu en direct',
      tr: 'Canlı önizleme'
    },
    'توقيع GlobxLink المخصص؛ تُحدَّث المعاينة أثناء الكتابة.': {
      en: 'Custom GlobxLink signature; the preview updates as you type.',
      fr: 'Signature GlobxLink personnalisée ; l’aperçu se met à jour pendant la saisie.',
      tr: 'GlobxLink özel imzası; yazdıkça önizleme güncellenir.'
    },
    'توقيع GlobxLink بخطوط زرقاء وزخرفة اتصالات عالمية.': {
      en: 'GlobxLink signature with blue accents and a global connectivity motif.',
      fr: 'Signature GlobxLink aux accents bleus et au motif de connectivité mondiale.',
      tr: 'Mavi vurgular ve küresel bağlantı motifi içeren GlobxLink imzası.'
    },
    'توقيع MedicallyPlus بالهوية الطبية الفيروزية، الشعار المزدوج والموجة السفلية.': {
      en: 'MedicallyPlus signature with a teal medical identity, dual logo and lower wave.',
      fr: 'Signature MedicallyPlus à l’identité médicale turquoise, au double logo et à l’onde inférieure.',
      tr: 'Turkuaz tıbbi kimlik, çift logo ve alt dalga içeren MedicallyPlus imzası.'
    },
    'نسبة العرض 2.5 : 1': {
      en: 'Aspect ratio 2.5:1',
      fr: 'Format 2,5:1',
      tr: 'En-boy oranı 2,5:1'
    },
    'الخلفية البيضاء في المعاينة فقط، ويمكن تصدير ملف شفاف.': {
      en: 'The white background is preview-only; you can export with a transparent background.',
      fr: 'Le fond blanc est réservé à l’aperçu ; vous pouvez exporter avec un fond transparent.',
      tr: 'Beyaz arka plan yalnızca önizleme içindir; şeffaf arka planla dışa aktarabilirsiniz.'
    },
    'صورة PNG جاهزة للاستخدام والتعديل': {
      en: 'PNG image ready to use and edit',
      fr: 'Image PNG prête à être utilisée et modifiée',
      tr: 'Kullanıma ve düzenlemeye hazır PNG görseli'
    },
    'تواقيع موظفي GlobxLink': {
      en: 'GlobxLink employee signatures',
      fr: 'Signatures des employés GlobxLink',
      tr: 'GlobxLink çalışan imzaları'
    },
    '0 موظفين': {
      en: '0 employees',
      fr: '0 employé',
      tr: '0 çalışan'
    },
    'اختر موظفًا لتعديل توقيعه. لكل شركة موظفوها وملفاتها المستقلة.': {
      en: 'Select an employee to edit their signature. Each company has its own employees and files.',
      fr: 'Sélectionnez un employé pour modifier sa signature. Chaque entreprise a ses propres employés et fichiers.',
      tr: 'İmzasını düzenlemek için bir çalışan seçin. Her şirketin çalışanları ve dosyaları ayrıdır.'
    },
    'لم يتم حفظ أي موظف بعد.': {
      en: 'No employees have been saved yet.',
      fr: 'Aucun employé n’a encore été enregistré.',
      tr: 'Henüz çalışan kaydedilmedi.'
    },
    'تصدير موظفي الشركة ZIP': {
      en: 'Export company employees as ZIP',
      fr: 'Exporter les employés de l’entreprise en ZIP',
      tr: 'Şirket çalışanlarını ZIP olarak dışa aktar'
    },
    'تصدير موظفي الشركة SVG — ZIP': {
      en: 'Export company employees as SVG — ZIP',
      fr: 'Exporter les employés de l’entreprise en SVG — ZIP',
      tr: 'Şirket çalışanlarını SVG — ZIP olarak dışa aktar'
    },
    'تصدير تواقيع الشركتين معًا ZIP': {
      en: 'Export both companies’ signatures as ZIP',
      fr: 'Exporter les signatures des deux entreprises en ZIP',
      tr: 'Her iki şirketin imzalarını ZIP olarak dışa aktar'
    },
    'تصدير الشركتين SVG — ZIP': {
      en: 'Export both companies as SVG — ZIP',
      fr: 'Exporter les deux entreprises en SVG — ZIP',
      tr: 'Her iki şirketi SVG — ZIP olarak dışa aktar'
    },
    'ملاحظة:': {
      en: 'Note:',
      fr: 'Remarque :',
      tr: 'Not:'
    },
    'الصور والبيانات تبقى مخزّنة محليًا داخل متصفحك عند الضغط على «حفظ الموظف»، ولا يتم رفعها إلى أي خادم. إذا مسحت بيانات المتصفح، قد تُحذف القائمة المحفوظة.': {
      en: 'Photos and data stay locally in your browser when you select “Save employee”; nothing is uploaded to a server. Clearing browser data may remove the saved list.',
      fr: 'Les photos et les données restent dans votre navigateur lorsque vous choisissez « Enregistrer l’employé » ; rien n’est envoyé à un serveur. La suppression des données du navigateur peut effacer la liste.',
      tr: '“Çalışanı kaydet” seçildiğinde fotoğraflar ve veriler tarayıcınızda yerel olarak kalır; hiçbir sunucuya yüklenmez. Tarayıcı verilerini temizlemek kayıtlı listeyi silebilir.'
    },
    'معاينة توقيع البريد الإلكتروني': {
      en: 'Email signature preview',
      fr: 'Aperçu de la signature e-mail',
      tr: 'E-posta imzası önizlemesi'
    },
    'Full name': {
      en: 'Full name',
      ar: 'الاسم الكامل',
      fr: 'Nom complet',
      tr: 'Ad soyad'
    },
    'Job title': {
      en: 'Job title',
      ar: 'المسمى الوظيفي',
      fr: 'Intitulé du poste',
      tr: 'İş unvanı'
    },
    'name@globxlink.com': {
      en: 'name@globxlink.com',
      ar: 'name@globxlink.com',
      fr: 'nom@globxlink.com',
      tr: 'ad@globxlink.com'
    },
    'second@globxlink.com': {
      en: 'second@globxlink.com',
      ar: 'second@globxlink.com',
      fr: 'secondaire@globxlink.com',
      tr: 'ikinci@globxlink.com'
    },
    'GLOBXLINK · EMPLOYEE SIGNATURE': {
      en: 'GLOBXLINK · EMPLOYEE SIGNATURE',
      ar: 'GLOBXLINK · توقيع الموظف',
      fr: 'GLOBXLINK · SIGNATURE EMPLOYÉ',
      tr: 'GLOBXLINK · ÇALIŞAN İMZASI'
    },
    'MEDICALLYPLUS · EMPLOYEE SIGNATURE': {
      en: 'MEDICALLYPLUS · EMPLOYEE SIGNATURE',
      ar: 'MEDICALLYPLUS · توقيع الموظف',
      fr: 'MEDICALLYPLUS · SIGNATURE EMPLOYÉ',
      tr: 'MEDICALLYPLUS · ÇALIŞAN İMZASI'
    },
    'لم تتوفر مساحة التخزين، استخدم تصدير PNG أو ZIP': {
      en: 'Storage is unavailable; use PNG or ZIP export',
      fr: 'Stockage indisponible ; utilisez l’exportation PNG ou ZIP',
      tr: 'Depolama kullanılamıyor; PNG veya ZIP dışa aktarmayı kullanın'
    },
    'حدث خطأ في عرض المعاينة': {
      en: 'An error occurred while rendering the preview',
      fr: 'Une erreur est survenue lors du rendu de l’aperçu',
      tr: 'Önizleme oluşturulurken bir hata oluştu'
    },
    'تم تغيير الصورة الشخصية': {
      en: 'Profile photo updated',
      fr: 'Photo de profil mise à jour',
      tr: 'Profil fotoğrafı güncellendi'
    },
    'تعذرت قراءة الصورة، جرّب PNG أو JPG': {
      en: 'Could not read the image; try PNG or JPG',
      fr: 'Impossible de lire l’image ; essayez un fichier PNG ou JPG',
      tr: 'Görsel okunamadı; PNG veya JPG deneyin'
    },
    'تم تحديث الشعار الافتراضي للبراند': {
      en: 'Default brand logo updated',
      fr: 'Logo de marque par défaut mis à jour',
      tr: 'Varsayılan marka logosu güncellendi'
    },
    'تعذرت قراءة الشعار': {
      en: 'Could not read the logo',
      fr: 'Impossible de lire le logo',
      tr: 'Logo okunamadı'
    },
    'موظف بدون اسم': {
      en: 'Unnamed employee',
      fr: 'Employé sans nom',
      tr: 'Adsız çalışan'
    },
    'تعديل الموظف': {
      en: 'Edit employee',
      fr: 'Modifier l’employé',
      tr: 'Çalışanı düzenle'
    },
    'حذف الموظف': {
      en: 'Delete employee',
      fr: 'Supprimer l’employé',
      tr: 'Çalışanı sil'
    },
    'حذف الموظف من القائمة المحفوظة؟': {
      en: 'Delete this employee from the saved list?',
      fr: 'Supprimer cet employé de la liste enregistrée ?',
      tr: 'Bu çalışan kayıtlı listeden silinsin mi?'
    },
    'تم حذف الموظف': {
      en: 'Employee deleted',
      fr: 'Employé supprimé',
      tr: 'Çalışan silindi'
    },
    'لا يوجد موظفون محفوظون لهذا البراند بعد. أدخل بيانات أول موظف ثم اضغط «حفظ الموظف».': {
      en: 'No employees are saved for this brand yet. Enter the first employee’s details, then select “Save employee”.',
      fr: 'Aucun employé n’est encore enregistré pour cette marque. Saisissez les informations du premier employé, puis choisissez « Enregistrer l’employé ».',
      tr: 'Bu marka için henüz çalışan kaydedilmedi. İlk çalışanın bilgilerini girip “Çalışanı kaydet” seçeneğine basın.'
    },
    'أدخل اسم الموظف أولًا': {
      en: 'Enter the employee’s name first',
      fr: 'Saisissez d’abord le nom de l’employé',
      tr: 'Önce çalışanın adını girin'
    },
    'تم حفظه مؤقتًا؛ التخزين الدائم غير متاح': {
      en: 'Saved temporarily; persistent storage is unavailable',
      fr: 'Enregistré temporairement ; le stockage persistant est indisponible',
      tr: 'Geçici olarak kaydedildi; kalıcı depolama kullanılamıyor'
    },
    'تم تجهيز التوقيع بصيغة PNG': {
      en: 'Signature exported as PNG',
      fr: 'Signature exportée au format PNG',
      tr: 'İmza PNG olarak dışa aktarıldı'
    },
    'تعذّر التصدير، تأكد من صلاحية صورة الموظف': {
      en: 'Export failed; check that the employee photo is valid',
      fr: 'Échec de l’exportation ; vérifiez que la photo de l’employé est valide',
      tr: 'Dışa aktarma başarısız; çalışan fotoğrafının geçerli olduğunu kontrol edin'
    },
    'تم تجهيز SVG: نصوص وزخارف متجهة وصور مضمنة': {
      en: 'SVG ready: vector text and decoration with embedded images',
      fr: 'SVG prêt : textes et décorations vectoriels avec images intégrées',
      tr: 'SVG hazır: gömülü görsellerle vektör metin ve süslemeler'
    },
    'تعذّر إنشاء SVG': {
      en: 'Could not create SVG',
      fr: 'Impossible de créer le SVG',
      tr: 'SVG oluşturulamadı'
    },
    'احفظ موظفًا واحدًا على الأقل': {
      en: 'Save at least one employee',
      fr: 'Enregistrez au moins un employé',
      tr: 'En az bir çalışan kaydedin'
    },
    'تعذّر تجهيز ملفات SVG': {
      en: 'Could not prepare SVG files',
      fr: 'Impossible de préparer les fichiers SVG',
      tr: 'SVG dosyaları hazırlanamadı'
    },
    'تعذر إنشاء ZIP': {
      en: 'Could not create ZIP',
      fr: 'Impossible de créer le ZIP',
      tr: 'ZIP oluşturulamadı'
    },
    'استُعيد الشعار الافتراضي': {
      en: 'Default logo restored',
      fr: 'Logo par défaut rétabli',
      tr: 'Varsayılan logo geri yüklendi'
    },
    'تم فتح التوقيع الافتراضي لهذا البراند': {
      en: 'Default signature for this brand opened',
      fr: 'Signature par défaut de cette marque ouverte',
      tr: 'Bu markanın varsayılan imzası açıldı'
    },
    'بدأ ملف موظف جديد؛ أدخل البيانات يدويًا أو ارفع السيرة الذاتية': {
      en: 'New employee profile started; enter the details manually or upload a resume',
      ar: 'بدأ ملف موظف جديد؛ أدخل البيانات يدويًا أو ارفع السيرة الذاتية',
      fr: 'Nouveau profil créé ; saisissez les informations ou importez un CV',
      tr: 'Yeni çalışan profili başlatıldı; bilgileri elle girin veya özgeçmiş yükleyin'
    }
  };

  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();
  const languageSelect = document.getElementById('languageSelector');
  const baseTitle = document.title;
  const storageKey = 'signature_studio_language_v1';
  let language = 'en';

  try {
    const savedLanguage = localStorage.getItem(storageKey);
    if (languages.includes(savedLanguage)) language = savedLanguage;
  } catch (error) {
    console.warn('Could not read the saved Signature Studio language preference.', error);
  }

  function brandLabel(value, locale) {
    return value === 'MedicallyPlus'
      ? ({ en: 'MedicallyPlus', fr: 'MedicallyPlus', tr: 'MedicallyPlus' }[locale] || value)
      : 'GlobxLink';
  }

  function translate(source, locale) {
    if (messages[source] && messages[source][locale]) return messages[source][locale];
    if (locale === 'ar') return source;

    let match = source.match(/^(\d+) موظف$/);
    if (match) {
      const count = match[1];
      if (locale === 'fr') return `${count} employé${count === '1' ? '' : 's'}`;
      if (locale === 'tr') return `${count} çalışan`;
      return `${count} employee${count === '1' ? '' : 's'}`;
    }

    match = source.match(/^تواقيع موظفي (GlobxLink|MedicallyPlus)$/);
    if (match) {
      const brand = brandLabel(match[1], locale);
      if (locale === 'fr') return `Signatures des employés ${brand}`;
      if (locale === 'tr') return `${brand} çalışan imzaları`;
      return `${brand} employee signatures`;
    }

    match = source.match(/^تم حفظ الموظف ضمن (GlobxLink|MedicallyPlus)$/);
    if (match) {
      const brand = brandLabel(match[1], locale);
      if (locale === 'fr') return `Employé enregistré dans ${brand}`;
      if (locale === 'tr') return `${brand} çalışanı kaydedildi`;
      return `Employee saved to ${brand}`;
    }

    match = source.match(/^تجهيز SVG (\d+) \/ (\d+)$/);
    if (match) {
      if (locale === 'fr') return `Préparation du SVG ${match[1]} / ${match[2]}`;
      if (locale === 'tr') return `SVG hazırlanıyor ${match[1]} / ${match[2]}`;
      return `Preparing SVG ${match[1]} / ${match[2]}`;
    }

    match = source.match(/^تجهيز (\d+) \/ (\d+)$/);
    if (match) {
      if (locale === 'fr') return `Préparation ${match[1]} / ${match[2]}`;
      if (locale === 'tr') return `Hazırlanıyor ${match[1]} / ${match[2]}`;
      return `Preparing ${match[1]} / ${match[2]}`;
    }

    match = source.match(/^تم تصدير (\d+) توقيع SVG$/);
    if (match) {
      if (locale === 'fr') return `${match[1]} signatures SVG exportées`;
      if (locale === 'tr') return `${match[1]} SVG imzası dışa aktarıldı`;
      return `${match[1]} SVG signatures exported`;
    }

    match = source.match(/^تم تصدير (\d+) توقيعًا في ملف ZIP$/);
    if (match) {
      if (locale === 'fr') return `${match[1]} signatures exportées dans un fichier ZIP`;
      if (locale === 'tr') return `${match[1]} imza ZIP dosyasına aktarıldı`;
      return `${match[1]} signatures exported to a ZIP file`;
    }

    match = source.match(/^شعار (GlobxLink|MedicallyPlus)$/);
    if (match) {
      const brand = brandLabel(match[1], locale);
      if (locale === 'fr') return `Logo ${brand}`;
      if (locale === 'tr') return `${brand} logosu`;
      return `${brand} logo`;
    }

    if (source.startsWith('تم حفظ الموظف ضمن ')) {
      if (locale === 'fr') return `Employé enregistré dans ${source.slice('تم حفظ الموظف ضمن '.length)}`;
      if (locale === 'tr') return `${source.slice('تم حفظ الموظف ضمن '.length)} çalışanı kaydedildi`;
      return `Employee saved to ${source.slice('تم حفظ الموظف ضمن '.length)}`;
    }

    return source;
  }

  function renderText(source, locale) {
    const leading = source.match(/^\s*/)[0];
    const trailing = source.match(/\s*$/)[0];
    const content = source.slice(leading.length, source.length - trailing.length || undefined);
    return `${leading}${translate(content, locale)}${trailing}`;
  }

  function isKnownTranslation(source, current) {
    return languages.some(locale => renderText(source, locale) === current);
  }

  function updateText(node) {
    const current = node.nodeValue;
    if (!current.trim()) return;

    const source = originalText.get(node);
    const original = source === undefined || !isKnownTranslation(source, current)
      ? current
      : source;
    if (source === undefined || original !== source) originalText.set(node, original);

    const localized = renderText(original, language);
    if (node.nodeValue !== localized) node.nodeValue = localized;
  }

  function updateAttribute(element, attribute) {
    const current = element.getAttribute(attribute);
    if (current === null) return;

    let originals = originalAttributes.get(element);
    if (!originals) {
      originals = new Map();
      originalAttributes.set(element, originals);
    }

    const source = originals.get(attribute);
    const original = source === undefined || !isKnownTranslation(source, current)
      ? current
      : source;
    if (source === undefined || original !== source) originals.set(attribute, original);

    const localized = translate(original, language);
    if (current !== localized) element.setAttribute(attribute, localized);
  }

  function localizeTree(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node = root.nodeType === Node.TEXT_NODE ? root : walker.nextNode();
    while (node) {
      updateText(node);
      node = walker.nextNode();
    }

    const elements = root.nodeType === Node.ELEMENT_NODE
      ? [root, ...root.querySelectorAll('*')]
      : root.querySelectorAll
        ? Array.from(root.querySelectorAll('*'))
        : [];
    elements.forEach(element => {
      ['alt', 'title', 'aria-label', 'placeholder'].forEach(attribute => {
        updateAttribute(element, attribute);
      });
    });
  }

  function applyLanguage(nextLanguage) {
    if (!languages.includes(nextLanguage)) return;
    language = nextLanguage;
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    if (languageSelect) languageSelect.value = language;
    document.title = translate(baseTitle, language);
    localizeTree(document.body);

    try {
      localStorage.setItem(storageKey, language);
    } catch (error) {
      console.warn('Could not save the Signature Studio language preference.', error);
    }
  }

  const observer = new MutationObserver(records => {
    records.forEach(record => {
      if (record.type === 'characterData') {
        updateText(record.target);
        return;
      }

      if (record.type === 'attributes') {
        updateAttribute(record.target, record.attributeName);
        return;
      }

      record.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
          localizeTree(node);
        }
      });
    });
  });

  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['alt', 'title', 'aria-label', 'placeholder']
  });

  if (languageSelect) {
    languageSelect.addEventListener('change', () => applyLanguage(languageSelect.value));
  }

  applyLanguage(language);
})();
