export type WorkspacePayload = {
  connected: boolean;
  problem?: string;
  account: { email: string | null; name: string | null; role: string | null } | null;
  transactions: Array<Record<string, string | number | null>>;
  organizations: Array<Record<string, string | null>>;
  enquiries: Array<Record<string, string | null>>;
  milestones: Array<Record<string, string | null>>;
  documents: Array<Record<string, string | null>>;
  issues: Array<Record<string, string | null>>;
  requirements: Array<Record<string, string | null>>;
};

const frenchTranslations: Record<string, string> = {
  "WORKSPACE": "ESPACE DE TRAVAIL",
  "COORDINATION": "COORDINATION",
  "REFERENCE": "RÉFÉRENCE",
  "Workspace": "Espace de travail",
  "Overview": "Vue d’ensemble",
  "Transactions": "Transactions",
  "Provider network": "Réseau de prestataires",
  "Requests": "Demandes",
  "Coordination flow": "Flux de coordination",
  "Milestones": "Jalons",
  "Documents": "Documents",
  "Issues & actions": "Problèmes et actions",
  "When Something Changes": "Lorsqu’un changement survient",
  "Evidence & checks": "Preuves et vérifications",
  "How Our Fees Work": "Nos honoraires",
  "Reports": "Rapports",
  "Help & scope": "Aide et périmètre",
  "Choose language": "Choisir la langue",
  "Open navigation": "Ouvrir la navigation",
  "Close navigation": "Fermer la navigation",
  "Skip to content": "Passer au contenu",
  "Trade coordination": "Coordination commerciale",
  "Connected workspace": "Espace de travail connecté",
  "Waiting for Supabase": "En attente de Supabase",
  "Workspace / 01": "Espace de travail / 01",
  "Workspace / 02": "Espace de travail / 02",
  "Workspace / 03": "Espace de travail / 03",
  "Workspace / 04": "Espace de travail / 04",
  "Coordination / Method": "Coordination / Méthode",
  "Coordination / 01": "Coordination / 01",
  "Coordination / 02": "Coordination / 02",
  "Coordination / 03": "Coordination / 03",
  "Reference / Evidence": "Référence / Preuves",
  "Reference / Fees": "Référence / Honoraires",
  "Reference / Reporting": "Référence / Rapports",
  "Reference / Guidance": "Référence / Guide",
  "Coordination overview": "Vue d’ensemble de la coordination",
  "One transaction. A clear operational picture.": "Une transaction. Une vision opérationnelle claire.",
  "View transaction record": "Voir la fiche de transaction",
  "Live register of scoped coordination engagements.": "Registre à jour des opérations de coordination définies.",
  "View selected record": "Voir la fiche sélectionnée",
  "See How Trade Coordination Works": "Découvrez le fonctionnement de la coordination commerciale",
  "Four connected stages. Progress and the selected record are read from Supabase.": "Quatre étapes connectées. La progression et la fiche sélectionnée proviennent de Supabase.",
  "Agreed milestone monitoring and progress follow-up.": "Suivi des jalons convenus et de l’avancement.",
  "Evidence and documents recorded for the selected engagement.": "Preuves et documents enregistrés pour l’opération sélectionnée.",
  "Documenting discrepancies and coordinating follow-up.": "Consigner les écarts et coordonner leur suivi.",
  "A structured way to manage changes, delays and other issues during a transaction.": "Une méthode structurée pour gérer les changements, retards et autres problèmes liés à une transaction.",
  "Organizations and counterparties currently recorded in the workspace.": "Organisations et contreparties actuellement enregistrées dans l’espace de travail.",
  "Live enquiries and service requests received by the workspace.": "Demandes de renseignements et de services reçues dans l’espace de travail.",
  "A live summary derived from workspace records.": "Synthèse à jour établie à partir des données de l’espace de travail.",
  "How to use this workspace and interpret the records displayed.": "Comment utiliser cet espace de travail et interpréter les données affichées.",
  "A layered, evidence-based approach to understand providers, products and transaction readiness.": "Une approche fondée sur plusieurs niveaux de preuves pour évaluer les prestataires, les produits et la préparation des transactions.",
  "Every engagement is scoped before work begins.": "Chaque mission fait l’objet d’un périmètre défini avant le début des travaux.",
  "All transactions": "Toutes les transactions",
  "Transaction record": "Fiche de transaction",
  "Open record": "Ouvrir la fiche",
  "Open transaction management": "Gérer les transactions",
  "No transactions yet": "Aucune transaction pour le moment",
  "Create a transaction to see its live coordination record here.": "Créez une transaction pour afficher ici sa fiche de coordination à jour.",
  "Transaction register": "Registre des transactions",
  "Selected transaction": "Transaction sélectionnée",
  "No transactions have been created yet.": "Aucune transaction n’a encore été créée.",
  "No milestones recorded for this transaction.": "Aucun jalon enregistré pour cette transaction.",
  "No documents recorded for this transaction.": "Aucun document enregistré pour cette transaction.",
  "No issues recorded for this transaction.": "Aucun problème enregistré pour cette transaction.",
  "No organizations are recorded yet.": "Aucune organisation n’est encore enregistrée.",
  "No requests have been received yet.": "Aucune demande n’a encore été reçue.",
  "No requirements recorded for this transaction.": "Aucune exigence enregistrée pour cette transaction.",
  "Connect Supabase and sign in to load live workspace records.": "Connectez Supabase et connectez-vous pour charger les données à jour de l’espace de travail.",
  "Records on this page are loaded from your authenticated Supabase workspace.": "Les données de cette page proviennent de votre espace de travail Supabase authentifié.",
  "Sign out": "Se déconnecter",
  "Sign in": "Se connecter",
  "Setup required": "Configuration requise",
  "The database schema is out of date. Run every migration in supabase/migrations, then reload.": "Le schéma de la base de données n’est pas à jour. Exécutez toutes les migrations de supabase/migrations, puis rechargez la page.",
  "Workspace records could not be loaded. Try again shortly.": "Les données de l’espace de travail n’ont pas pu être chargées. Réessayez dans un instant.",
  "Administration": "Administration",
  "Live · Supabase": "Supabase connecté",
  "Supabase connected": "Supabase connecté",
  "Supabase not connected": "Supabase non connecté",
  "Live workspace": "Espace de travail en direct",
  "Authenticated · Supabase": "Authentifié · Supabase",
  "Configure Supabase to load live records · V1.3": "Configurez Supabase pour charger les données à jour · V1.3",
  "Live transaction records": "Transactions à jour",
  "Milestones complete": "Jalons terminés",
  "Recorded for selected transaction": "Enregistrés pour la transaction sélectionnée",
  "Documents received": "Documents reçus",
  "Require follow-up": "Nécessitent un suivi",
  "Coordination stages": "Étapes de coordination",
  "One transaction. Four connected stages.": "Une transaction. Quatre étapes connectées.",
  "Explore workflow": "Explorer le processus",
  "View all": "Tout afficher",
  "View requirements": "Voir les exigences",
  "Open requirements": "Ouvrir les exigences",
  "View issues": "Voir les problèmes",
  "Product specifications": "Spécifications du produit",
  "Quantity": "Quantité",
  "Quality": "Qualité",
  "Packaging": "Emballage",
  "Labelling": "Étiquetage",
  "Required documents": "Documents requis",
  "Delivery": "Livraison",
  "Milestone progress": "Progression des jalons",
  "Milestone": "Jalon",
  "Planned date": "Date prévue",
  "Status": "Statut",
  "Responsible party": "Partie responsable",
  "Document register": "Registre des documents",
  "Issue register": "Registre des problèmes",
  "Issue": "Problème",
  "Next action": "Prochaine action",
  "Follow-up date": "Date de suivi",
  "Reference / product": "Référence / produit",
  "Buyer / supplier": "Acheteur / fournisseur",
  "Corridor": "Corridor commercial",
  "Current stage": "Étape actuelle",
  "Record": "Fiche",
  "Organization": "Organisation",
  "Type": "Type",
  "Location": "Emplacement",
  "Evidence state": "État des preuves",
  "Details": "Détails",
  "Open organizations": "Ouvrir les organisations",
  "Request": "Demande",
  "Company / contact": "Entreprise / contact",
  "Product": "Produit",
  "Manage enquiries": "Gérer les demandes",
  "Requests shown here come from authenticated workspace enquiries.": "Les demandes affichées proviennent des demandes authentifiées de l’espace de travail.",
  "Recorded milestone completion": "Jalons terminés et enregistrés",
  "Next scheduled milestone": "Prochain jalon prévu",
  "Based on the selected transaction.": "D’après la transaction sélectionnée.",
  "Milestone register": "Registre des jalons",
  "Document receipt is not equivalent to independent verification or technical certification.": "La réception d’un document ne constitue pas une vérification indépendante ni une certification technique.",
  "Current follow-up actions": "Actions de suivi en cours",
  "There are no open issues in the selected transaction.": "Aucun problème ouvert pour la transaction sélectionnée.",
  "Stage progress reflects the current transaction record.": "L’avancement de l’étape reflète la fiche de transaction actuelle.",
  "Verify": "Vérifier",
  "Structure": "Structurer",
  "Track": "Suivre",
  "Coordinate": "Coordonner",
  "Review available information and evidence.": "Examiner les informations et les preuves disponibles.",
  "Clarify what has been agreed.": "Clarifier les éléments convenus.",
  "Keep progress and outstanding requirements visible.": "Suivre l’avancement et les exigences en attente.",
  "Turn updates and discrepancies into actions.": "Transformer les mises à jour et les écarts en actions.",
  "Complete": "Terminé",
  "Pending": "En attente",
  "In Progress": "En cours",
  "Scheduled": "Planifié",
  "Outstanding": "En suspens",
  "Received": "Reçu",
  "Under Review": "En cours d’examen",
  "Rejected": "Rejeté",
  "Not assigned": "Non attribué",
  "Not recorded": "Non renseigné",
  "Not specified": "Non précisé",
  "Received date": "Date de réception",
  "Date recorded": "Date d’enregistrement",
  "Product photograph (illustrative)": "Photo du produit (illustration)",
  "Started": "Début",
  "Target delivery": "Livraison cible",
  "Buyer": "Acheteur",
  "Supplier": "Fournisseur",
  "Trade corridor": "Corridor commercial",
  "Current coordination stage": "Étape actuelle de coordination",
  "Transaction overview": "Aperçu de la transaction",
  "Origin / destination": "Origine / destination",
  "Coordination record": "Fiche de coordination",
  "Milestone status distribution": "Répartition des jalons par statut",
  "Document status distribution": "Répartition des documents par statut",
  "Counts for the selected transaction.": "Totaux pour la transaction sélectionnée.",
  "Workspace guidance": "Guide de l’espace de travail",
  "Are transaction records live?": "Les fiches de transaction sont-elles à jour ?",
  "Yes. Transaction, milestone, document, issue, organization and enquiry records on the operational pages are read from your authenticated Supabase workspace.": "Oui. Les transactions, jalons, documents, problèmes, organisations et demandes affichés dans les pages opérationnelles proviennent de votre espace de travail Supabase authentifié.",
  "What does a status mean?": "Que signifie un statut ?",
  "Each status reflects the current recorded state of an individual item, not a universal provider certification.": "Chaque statut indique l’état enregistré d’un élément. Il ne constitue pas une certification générale du prestataire.",
  "Where can I update records?": "Où puis-je modifier les données ?",
  "Use the linked administration pages to manage transactions, organizations, enquiries and requirements.": "Utilisez les pages d’administration liées pour gérer les transactions, organisations, demandes et exigences.",
  "Service boundaries": "Limites du service",
  "Evidence and guidance content describes the coordination scope. It does not imply independent certification, guaranteed availability or commercial terms.": "Les preuves et les conseils décrivent le périmètre de coordination. Ils ne constituent pas une certification indépendante ni une garantie de disponibilité ou de conditions commerciales.",
  "Open operations administration": "Ouvrir l’administration des opérations",
  "Examples": "Exemples",
  "Example": "Exemple",
  "Provider-Stated": "Déclaré par le prestataire",
  "Information supplied by the business (provider or supplier).": "Informations fournies par l’entreprise (prestataire ou fournisseur).",
  "Company profile and business details": "Profil de l’entreprise et informations commerciales",
  "Product range and specifications": "Gamme de produits et spécifications",
  "Production capacity and lead times": "Capacité de production et délais",
  "Commercial terms (e.g. price, payment, MOQ)": "Conditions commerciales (prix, paiement, quantité minimale)",
  "Certificates and claims (e.g. quality, standards)": "Certificats et déclarations (qualité, normes)",
  "GlobxLink-Checked": "Vérifié par GlobxLink",
  "Checks performed by GlobxLink directly, within an agreed scope.": "Vérifications effectuées directement par GlobxLink, dans le périmètre convenu.",
  "Business identity and available documents (e.g. registration, tax, contact verification)": "Identité de l’entreprise et documents disponibles (immatriculation, fiscalité, coordonnées)",
  "Product and packaging review (labels, quantity, condition, basic conformity)": "Examen du produit et de l’emballage (étiquettes, quantité, état, conformité de base)",
  "On-site or remote observations (e.g. facility, stock, production readiness)": "Observations sur site ou à distance (installations, stock, préparation de la production)",
  "Consistency of information and documentation": "Cohérence des informations et des documents",
  "Shipment-readiness checks (within scope)": "Vérifications de préparation à l’expédition (dans le périmètre convenu)",
  "Partner-Assessed": "Évalué par un partenaire",
  "Specialist findings from qualified third-party partners.": "Conclusions spécialisées fournies par des partenaires tiers qualifiés.",
  "Laboratory testing (e.g. composition, purity, safety)": "Analyses en laboratoire (composition, pureté, sécurité)",
  "Technical measurements (e.g. dimensions, performance, material grade)": "Mesures techniques (dimensions, performances, qualité des matériaux)",
  "Formal quality inspections (e.g. pre-shipment inspection, quantity and condition)": "Contrôles qualité formels (inspection avant expédition, quantité et état)",
  "Product performance testing (where applicable)": "Essais de performance du produit, le cas échéant",
  "Independent inspection reports and evidence": "Rapports et preuves d’inspection indépendants",
  "Two Levels of Checks": "Deux niveaux de vérification",
  "Basic Physical Checks": "Vérifications physiques de base",
  "Visual and practical checks within an agreed scope (e.g. quantity, packaging, labelling, visible defects).": "Contrôles visuels et pratiques dans un périmètre convenu (quantité, emballage, étiquetage, défauts visibles).",
  "Specialist Inspections": "Inspections spécialisées",
  "In-depth technical or laboratory assessments carried out by qualified inspection partners.": "Évaluations techniques ou analyses approfondies réalisées par des partenaires d’inspection qualifiés.",
  "Checks are performed according to the scope agreed for each engagement. Provider statements, documentary evidence, GlobxLink observations and independent specialist findings are recorded distinctly.": "Les vérifications suivent le périmètre convenu pour chaque mission. Les déclarations des prestataires, preuves documentaires, observations de GlobxLink et conclusions des spécialistes sont consignées séparément.",
  "Identify": "Identifier",
  "An issue or change is identified against the agreed plan.": "Un problème ou un changement est constaté par rapport au plan convenu.",
  "Document": "Consigner",
  "Record the issue, the available information and its impact.": "Consigner le problème, les informations disponibles et son impact.",
  "Communicate": "Communiquer",
  "Inform the relevant parties and confirm the facts and next steps.": "Informer les parties concernées et confirmer les faits et les prochaines étapes.",
  "Assign": "Attribuer",
  "Agree on the required action, responsible party and a new timeline (if needed).": "Convenir de l’action requise, de la partie responsable et d’un nouveau calendrier si nécessaire.",
  "Follow Up": "Assurer le suivi",
  "Track the action, capture updates and keep the transaction record current.": "Suivre l’action, consigner les mises à jour et tenir la fiche de transaction à jour.",
  "Coordination is not only about following the plan.": "La coordination ne consiste pas seulement à suivre le plan.",
  "It is also about making changes, discrepancies and next actions visible when the plan changes.": "Elle consiste aussi à rendre visibles les changements, les écarts et les prochaines actions lorsque le plan évolue.",
  "Fixed Service Fees": "Frais de service fixes",
  "For defined work with a clear scope and deliverable.": "Pour des travaux définis avec un périmètre et un livrable clairs.",
  "Provider Request or Trade Readiness Assessment": "Demande de prestataire ou évaluation de préparation commerciale",
  "Review a requirement, assess relevant providers or a specific transaction, and deliver a structured output (e.g. shortlist or assessment).": "Examiner un besoin, évaluer des prestataires pertinents ou une transaction spécifique, puis fournir un résultat structuré (liste restreinte ou évaluation).",
  "Project-Based Coordination": "Coordination par projet",
  "For end-to-end or multi-stage transaction support.": "Pour un accompagnement de bout en bout ou en plusieurs étapes.",
  "Transaction Execution Coordination": "Coordination de l’exécution de la transaction",
  "Coordinate an agreed transaction, adapting to its complexity, scope and milestones (e.g. production, documentation, inspections and delivery follow-up).": "Coordonner une transaction convenue selon sa complexité, son périmètre et ses jalons (production, documents, inspections et suivi de livraison).",
  "Transparent Third-Party Costs": "Frais de tiers transparents",
  "For external services when required, clearly identified and agreed in advance.": "Pour les services externes nécessaires, clairement identifiés et convenus à l’avance.",
  "Inspections, Laboratory Testing or Travel": "Inspections, analyses en laboratoire ou déplacements",
  "Costs such as product inspections, laboratory testing or on-ground visits are quoted separately and passed through at cost (or at an agreed rate).": "Les coûts d’inspection des produits, d’analyses en laboratoire ou de visites sur place sont chiffrés séparément et facturés au coût réel ou au tarif convenu.",
  "Fees reflect requirements, complexity and coordination, not simply the value of the goods. Ongoing support may be arranged through defined coordination retainers.": "Les honoraires dépendent des exigences, de la complexité et de la coordination, et non uniquement de la valeur des marchandises. Un accompagnement continu peut être organisé au moyen d’un forfait de coordination défini.",
  "Clear scope. Transparent fees. No unexpected commitments.": "Un périmètre clair. Des honoraires transparents. Aucun engagement inattendu.",
  "Trade corridors & sectors": "Corridors commerciaux et secteurs",
  "Current commercial focus and future expansion": "Priorité commerciale actuelle et expansion future",
  "Africa — Demand Market": "Afrique — Marché de la demande",
  "African SMEs and businesses seeking reliable cross-border trade execution.": "PME et entreprises africaines recherchant une exécution fiable de leurs échanges transfrontaliers.",
  "Türkiye — Current Provider-Network Focus": "Türkiye — Priorité actuelle du réseau de prestataires",
  "Manufacturers, suppliers and service providers across the initial focus sectors.": "Fabricants, fournisseurs et prestataires de services des secteurs prioritaires initiaux.",
  "China — Expansion Market": "Chine — Marché d’expansion",
  "Provider-network development and future corridor expansion.": "Développement du réseau de prestataires et extension future des corridors.",
  "Current: Türkiye to Africa": "Actuel : de la Türkiye vers l’Afrique",
  "Developing pilot: Africa to Türkiye": "Pilote en développement : de l’Afrique vers la Türkiye",
  "Packaging & Industrial Supplies": "Emballages et fournitures industrielles",
  "Packaging materials, industrial packaging, consumables and essential business supplies.": "Matériaux d’emballage, emballages industriels, consommables et fournitures essentielles.",
  "Approved sector list: remaining categories not specified in the requirements document.": "Liste des secteurs approuvés : les autres catégories ne sont pas précisées dans le document d’exigences.",
  "Service scope": "Périmètre des services",
  "Provider Request": "Demande de prestataire",
  "Trade Readiness & Coordination Assessment": "Évaluation de préparation commerciale et de coordination",
  "Who it is for": "À qui s’adresse le service",
  "Businesses seeking relevant provider options.": "Entreprises recherchant des prestataires pertinents.",
  "Businesses preparing or coordinating a specific cross-border transaction.": "Entreprises préparant ou coordonnant une transaction transfrontalière précise.",
  "Problem": "Problème",
  "Limited visibility into available provider options.": "Visibilité limitée sur les prestataires disponibles.",
  "Unclear requirements, evidence, responsibilities and outstanding actions.": "Exigences, preuves, responsabilités et actions en attente peu claires.",
  "What GlobxLink does": "Ce que fait GlobxLink",
  "Review a requirement and identify relevant provider options based on available information.": "Examiner un besoin et identifier des prestataires pertinents d’après les informations disponibles.",
  "Review a specific transaction, its requirements, available evidence and outstanding actions.": "Examiner une transaction précise, ses exigences, les preuves disponibles et les actions en attente.",
  "What you receive": "Ce que vous recevez",
  "A structured shortlist based on available information.": "Une liste restreinte structurée d’après les informations disponibles.",
  "A scoped assessment of requirements, evidence and outstanding actions.": "Une évaluation délimitée des exigences, des preuves et des actions en attente.",
  "Outside scope": "Hors périmètre",
  "A shortlist does not guarantee availability, suitability or commercial terms.": "Une liste restreinte ne garantit ni la disponibilité, ni l’adéquation, ni les conditions commerciales.",
  "No escrow, fund holding, freight handling or guaranteed transaction outcomes.": "Ni séquestre, ni détention de fonds, ni gestion du fret, ni résultat de transaction garanti.",
  "Pricing": "Tarification",
  "Fixed fee for defined scope.": "Honoraires fixes pour un périmètre défini.",
  "Fixed assessment fee; execution coordination priced by project.": "Honoraires fixes pour l’évaluation ; coordination de l’exécution tarifée par projet.",
  "Every engagement is scoped before work begins. Our fees reflect the requirements, complexity and coordination involved, not simply the value of the goods being traded.": "Chaque mission est délimitée avant le début des travaux. Nos honoraires reflètent les exigences, la complexité et la coordination nécessaires, et pas seulement la valeur des marchandises.",
  "We use fixed fees for defined assessments and provider requests, and project-based fees for transaction execution coordination. Ongoing support can be arranged through defined coordination retainers.": "Nous appliquons des honoraires fixes aux évaluations définies et aux demandes de prestataires, et des honoraires par projet à la coordination de l’exécution. Un accompagnement continu peut être organisé au moyen de forfaits de coordination définis.",
  "Any external costs, including inspections, laboratory testing, travel and other third-party services, are identified separately and agreed with you in advance.": "Tous les frais externes (inspections, analyses en laboratoire, déplacements et autres services de tiers) sont identifiés séparément et convenus avec vous à l’avance.",
  "Evidence legend": "Légende des preuves",
  "Provider statement ≠ direct check ≠ specialist finding. No blanket certification.": "Déclaration du prestataire ≠ vérification directe ≠ conclusion d’un spécialiste. Aucune certification générale.",
};

export function createWorkspaceBridge(payload: WorkspacePayload) {
  const serialized = JSON.stringify(payload).replace(/</g, "\\u003c");
  const serializedFrenchTranslations = JSON.stringify(frenchTranslations).replace(/</g, "\\u003c");

  return String.raw`const frenchWorkspaceTranslations = ${serializedFrenchTranslations};
const liveWorkspace = ${serialized};
// Signed-out visitors get the public V1.3 workspace with its illustrative content; signed-in users get live records.
const liveMode = liveWorkspace.connected || Boolean(liveWorkspace.problem);
// One language choice (the gxl-language cookie) is shared by the landing, login, admin and workspace pages.
const sharedLanguage = document.cookie.match(/(?:^|; )gxl-language=(en|ar|tr|fr)(?:;|$)/);
if (sharedLanguage) lang = sharedLanguage[1];
selector.addEventListener('change', () => { document.cookie = 'gxl-language=' + selector.value + '; Path=/; Max-Age=31536000; SameSite=Lax'; });
const liveEscape = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const liveStatus = value => {
  const normalized = String(value || 'pending').replaceAll('_', ' ').replaceAll('-', ' ');
  if (normalized.toLowerCase() === 'completed') return 'Complete';
  if (normalized.toLowerCase() === 'accepted for record') return 'Received';
  if (normalized.toLowerCase() === 'not reviewed' || normalized.toLowerCase() === 'not started') return 'Pending';
  return normalized.replace(/\b\w/g, character => character.toUpperCase());
};
const liveDate = value => value ? liveEscape(String(value).slice(0, 10)) : '—';
const liveTransactions = liveWorkspace.transactions;
const liveSelected = liveTransactions[0] || null;
const liveOrganizations = new Map(liveWorkspace.organizations.map(item => [item.id, item]));
const liveBuyer = liveSelected ? liveOrganizations.get(liveSelected.buyer_id) : null;
const liveSupplier = liveSelected ? liveOrganizations.get(liveSelected.supplier_id) : null;
const liveTransactionTitle = item => item.product || item.product_name || item.title || item.reference;
const liveParty = item => item ? [item.name, item.country].filter(Boolean).join(' · ') : 'Not recorded';
const liveEmptyRow = (message, count) => [ '<span class="muted">' + liveEscape(message) + '</span>', ...Array(Math.max(0, count - 1)).fill('') ];
const liveMilestones = liveWorkspace.milestones.map(item => [
  '<strong>' + liveEscape(item.title || item.name) + '</strong>',
  liveDate(item.planned_date || item.due_date),
  st(liveEscape(liveStatus(item.phase1_status || item.status))),
  liveEscape(item.responsible_party || 'Not assigned')
]);
const liveDocuments = liveWorkspace.documents.map(item => [
  '<strong>' + liveEscape(item.document_name || item.name) + '</strong>',
  st(liveEscape(liveStatus(item.review_status))),
  liveDate(item.created_at),
  liveEscape(item.source_party || 'Not recorded')
]);
const liveIssues = liveWorkspace.issues.map(item => {
  const responsible = item.responsible_org_id ? liveOrganizations.get(item.responsible_org_id) : null;
  return [
    '<strong>' + liveEscape(item.title) + '</strong>',
    liveEscape(responsible ? responsible.name : 'Not assigned'),
    liveEscape(item.next_action || 'No next action recorded'),
    liveDate(item.due_date || item.deadline),
    st(liveEscape(liveStatus(item.status)))
  ];
});
const liveTable = (headers, rows, emptyMessage) => table(headers, rows.length ? rows : [liveEmptyRow(emptyMessage, headers.length)]);
// Only Admin and Operations can open the administration pages; viewers stay in the workspace.
const liveCanManage = Boolean(liveWorkspace.account && ['admin', 'operations'].includes(liveWorkspace.account.role));
const liveAdminTransaction = item => liveCanManage ? '<a class="link" href="/admin/transactions/' + encodeURIComponent(item.id) + '" target="_top">Open record ' + icon('arrow') + '</a>' : '';
const liveSelectTransaction = item => liveSelected && item.id === liveSelected.id
  ? '<span class="small muted">Selected</span>'
  : '<a class="link" href="/workspace?transaction=' + encodeURIComponent(item.id) + '#record" target="_top">View here</a>';
const liveTransactionCard = () => {
  if (!liveSelected) {
    return '<section class="card transaction"><h2>No transactions yet</h2><p class="muted">Create a transaction to see its live coordination record here.</p><a class="outline primary" href="/admin/transactions" target="_top">Open transaction management</a></section>';
  }
  const reference = liveEscape(liveSelected.reference || 'Transaction');
  const product = liveEscape(liveTransactionTitle(liveSelected));
  const stage = liveEscape(liveStatus(liveSelected.current_stage || liveSelected.stage));
  const stageText = liveSelected.current_stage || liveSelected.stage;
  const stageIndex = ['verify', 'structure', 'track', 'coordinate'].indexOf(String(stageText || '').toLowerCase());
  return '<section class="card transaction"><div class="record-top"><img class="product-photo" src="' + productPhoto + '" alt="Product photograph (illustrative)"><div class="record-title"><span class="ref">' + reference + '</span><h2 class="tx-title">' + product + '</h2><p>' + liveEscape(liveSelected.sector || 'Trade coordination') + '</p></div><div>' + st(stage) + '<div class="record-dates"><div><small>Started</small><strong>' + liveDate(liveSelected.start_date || liveSelected.created_at) + '</strong></div><div><small>Target delivery</small><strong>' + liveDate(liveSelected.target_completion_date) + '</strong></div><div class="record-action">' + liveAdminTransaction(liveSelected) + '</div></div></div></div><div class="tx-meta"><div><span>Buyer</span><strong>' + liveEscape(liveParty(liveBuyer)) + '</strong></div><div><span>Supplier</span><strong>' + liveEscape(liveParty(liveSupplier)) + '</strong></div><div><span>Trade corridor</span><strong class="route" dir="ltr">' + liveEscape(liveSelected.corridor || [liveSelected.origin_country, liveSelected.destination_country].filter(Boolean).join(' → ') || 'Not recorded') + '</strong></div><div><span>Current coordination stage</span><strong>' + stage + '</strong></div></div></section>';
};
const liveStats = () => {
  const completeMilestones = liveWorkspace.milestones.filter(item => ['completed', 'complete'].includes(String(item.phase1_status || item.status).toLowerCase())).length;
  const receivedDocuments = liveWorkspace.documents.filter(item => ['received', 'accepted_for_record'].includes(String(item.review_status).toLowerCase())).length;
  const openIssues = liveWorkspace.issues.filter(item => !['resolved', 'closed'].includes(String(item.status).toLowerCase())).length;
  const cards = [
    ['Transactions', String(liveTransactions.length), 'Live transaction records', 'layers'],
    ['Milestones complete', completeMilestones + ' / ' + liveWorkspace.milestones.length, 'Recorded for selected transaction', 'flag'],
    ['Documents received', receivedDocuments + ' / ' + liveWorkspace.documents.length, 'Recorded for selected transaction', 'file'],
    ['Open issues', String(openIssues), 'Require follow-up', 'alert']
  ];
  return '<div class="grid stats">' + cards.map(item => '<div class="card stat"><div class="stat-label">' + item[0] + '</div><div class="tile-icon">' + icon(item[3]) + '</div><strong>' + item[1] + '</strong><p>' + item[2] + '</p></div>').join('') + '</div>';
};
const liveHeading = (label, title, description, action) => '<div class="heading"><div><div class="eyebrow">' + liveEscape(label) + '</div><h1>' + liveEscape(title) + '</h1><p>' + liveEscape(description) + '</p></div>' + (action || '') + '</div><div class="notice">' + icon('info') + '<span>' + (liveWorkspace.problem ? liveEscape(liveWorkspace.problem) : liveWorkspace.connected ? 'Records on this page are loaded from your authenticated Supabase workspace.' : 'Connect Supabase and sign in to load live workspace records.') + '</span></div>';
const liveStageFlow = compact => {
  const names = ['Verify', 'Structure', 'Track', 'Coordinate'];
  const current = String(liveSelected?.current_stage || liveSelected?.stage || '').toLowerCase();
  const currentIndex = names.map(name => name.toLowerCase()).indexOf(current);
  if (compact) {
    return '<div class="flow">' + names.map((name, index) => {
      const state = currentIndex < 0 ? 'Pending' : index < currentIndex ? 'Complete' : index === currentIndex ? 'In Progress' : 'Pending';
      return '<a class="stage ' + (index === currentIndex ? 'active' : '') + '" href="#flow/' + name.toLowerCase() + '"><div class="stage-top"><div class="tile-icon">' + icon(stages[index].i) + '</div><div><div class="index">STAGE 0' + (index + 1) + '</div><h3>' + name + '</h3></div></div><p>' + liveEscape(stages[index].desc) + '</p>' + st(state) + '</a>';
    }).join('') + '</div>';
  }
  return '<div class="grid full-flow">' + names.map((name, index) => {
    const state = currentIndex < 0 ? 'Pending' : index < currentIndex ? 'Complete' : index === currentIndex ? 'In Progress' : 'Pending';
    return '<article class="card flow-detail" id="stage-' + name.toLowerCase() + '"><div class="stage-top"><div class="tile-icon">' + icon(stages[index].i) + '</div><div><div class="index">STAGE 0' + (index + 1) + '</div><h2>' + name + '</h2></div></div><p class="description">' + liveEscape(stages[index].desc) + '</p>' + st(state) + '<div class="callout">Stage progress reflects the current transaction record.</div></article>';
  }).join('') + '</div>';
};
const liveRequirements = () => {
  const requirement = liveWorkspace.requirements[0];
  if (!requirement) return '<div class="card-body"><p class="muted">No requirements recorded for this transaction.</p><a class="link" href="/admin/requirements" target="_top">Open requirements ' + icon('arrow') + '</a></div>';
  const values = [['Product specifications', requirement.product], ['Quantity', requirement.quantity], ['Quality', requirement.quality], ['Packaging', requirement.packaging], ['Labelling', requirement.labelling], ['Required documents', requirement.documentation], ['Delivery', requirement.delivery]];
  return '<div class="card-body">' + data(values.filter(item => item[1]).map(item => [liveEscape(item[0]), liveEscape(item[1])])) + '<a class="link" href="/admin/requirements" target="_top">Open requirements ' + icon('arrow') + '</a></div>';
};
const liveRequirementCard = () => card('Agreed requirements', 'clipboard', liveRequirements(), '<a class="link" href="/admin/requirements" target="_top">View requirements ' + icon('arrow') + '</a>');
const liveMilestoneCard = () => card('Milestone progress', 'flag', liveTable(['Milestone', 'Planned date', 'Status', 'Responsible party'], liveMilestones, 'No milestones recorded for this transaction.'), link('milestones', 'View all'));
const liveDocumentCard = () => card('Document register', 'file', '<div class="mini-list">' + (liveDocuments.length ? liveDocuments.map(item => '<div class="mini-row">' + icon('file') + '<strong>' + item[0].replace(/<[^>]*>/g, '') + '</strong>' + item[1] + '</div>').join('') : '<p class="muted small">No documents recorded for this transaction.</p>') + '</div>', link('documents', 'View all'));
const liveIssueCard = () => card('Issues & actions', 'alert', liveIssues.length ? '<div class="issue-box">' + liveIssues.slice(0, 1).map(item => item[4] + '<h3>' + item[0].replace(/<[^>]*>/g, '') + '</h3><p>' + item[2] + '</p><div class="issue-foot"><div>Responsible party<strong>' + item[1] + '</strong></div><div>Follow-up<strong>' + item[3] + '</strong></div></div>').join('') + '</div>' : '<div class="issue-box"><p class="muted">No issues recorded for this transaction.</p></div>', link('issues', 'View issues'));
const liveTransactionRows = liveTransactions.map(item => {
  const buyer = liveOrganizations.get(item.buyer_id);
  const supplier = liveOrganizations.get(item.supplier_id);
  const stage = liveEscape(liveStatus(item.current_stage || item.stage));
  return ['<strong>' + liveEscape(item.reference) + '</strong><span class="small muted">' + liveEscape(liveTransactionTitle(item)) + '</span>', liveEscape(liveParty(buyer)) + ' / ' + liveEscape(liveParty(supplier)), liveEscape(item.corridor || 'Not recorded'), st(stage), [liveSelectTransaction(item), liveAdminTransaction(item)].filter(Boolean).join(' · ')];
});
const liveTransactionsView = () => liveHeading('Workspace / 02', 'Transactions', 'Live register of scoped coordination engagements.', btn('record', 'View selected record')) + card('Transaction register', 'layers', liveTable(['Reference / product', 'Buyer / supplier', 'Corridor', 'Current stage', 'Record'], liveTransactionRows, 'No transactions have been created yet.')) + (liveSelected ? section('Selected transaction') + liveTransactionCard() + liveStageFlow(true) : '');
const liveRecordView = () => liveHeading('Transactions / ' + (liveSelected?.reference || 'Record'), 'Transaction record', 'One transaction with its current database-backed coordination details.', btn('transactions', 'All transactions')) + recordNav('record') + liveTransactionCard() + (liveSelected ? '<div class="grid two">' + card('Transaction overview', 'box', '<div class="card-body">' + data([['Reference', liveEscape(liveSelected.reference)], ['Product', liveEscape(liveTransactionTitle(liveSelected))], ['Buyer', liveEscape(liveParty(liveBuyer))], ['Supplier', liveEscape(liveParty(liveSupplier))], ['Origin / destination', liveEscape(liveSelected.corridor || [liveSelected.origin_country, liveSelected.destination_country].filter(Boolean).join(' → ') || 'Not recorded')], ['Current stage', liveEscape(liveStatus(liveSelected.current_stage || liveSelected.stage))]]) + '</div>') + liveRequirementCard() + '</div>' + section('Coordination record') + '<div class="stack">' + card('Milestones', 'flag', liveTable(['Milestone', 'Planned date', 'Status', 'Responsible party'], liveMilestones, 'No milestones recorded for this transaction.')) + card('Documents', 'file', liveTable(['Document', 'Status', 'Date recorded', 'Responsible party'], liveDocuments, 'No documents recorded for this transaction.')) + card('Issues & actions', 'alert', liveTable(['Issue', 'Responsible party', 'Next action', 'Follow-up date', 'Status'], liveIssues, 'No issues recorded for this transaction.')) + '</div>' : '');
if (liveMode) {
views.overview = () => liveHeading('Workspace / 01', 'Coordination overview', 'One transaction. A clear operational picture.', btn('record', 'View transaction record')) + liveStats() + liveTransactionCard() + section('Coordination stages', 'One transaction. Four connected stages.', link('flow', 'Explore workflow')) + liveStageFlow(true) + '<div class="grid split"><div class="stack">' + liveMilestoneCard() + liveRequirementCard() + '</div><div class="stack">' + liveDocumentCard() + liveIssueCard() + '</div></div>';
views.transactions = liveTransactionsView;
views.record = liveRecordView;
views.flow = () => liveHeading('Coordination / Method', 'See How Trade Coordination Works', 'Four connected stages. Progress and the selected record are read from Supabase.', btn('record', 'Transaction record')) + recordNav('flow') + (liveSelected ? liveTransactionCard() : '') + liveStageFlow(false);
views.milestones = () => liveHeading('Coordination / 01', 'Milestones', 'Agreed milestone monitoring and progress follow-up.', btn('record', 'Transaction record')) + recordNav('milestones') + (liveSelected ? liveTransactionCard() : '') + '<div class="grid two" style="margin-bottom:17px"><div class="card card-body"><div class="eyebrow">Recorded milestone completion</div><h2 style="margin-top:8px">' + liveWorkspace.milestones.filter(item => ['completed', 'complete'].includes(String(item.phase1_status || item.status).toLowerCase())).length + ' of ' + liveWorkspace.milestones.length + ' complete</h2><div class="progress"><span style="width:' + (liveWorkspace.milestones.length ? Math.round(liveWorkspace.milestones.filter(item => ['completed', 'complete'].includes(String(item.phase1_status || item.status).toLowerCase())).length / liveWorkspace.milestones.length * 100) : 0) + '%"></span></div></div><div class="card card-body"><div class="eyebrow">Next scheduled milestone</div><h2 style="margin-top:8px">' + liveDate(liveWorkspace.milestones.find(item => !['completed', 'complete'].includes(String(item.phase1_status || item.status).toLowerCase()))?.planned_date) + '</h2><p class="muted small">Based on the selected transaction.</p></div></div>' + card('Milestone register', 'flag', liveTable(['Milestone', 'Planned date', 'Status', 'Responsible party'], liveMilestones, 'No milestones recorded for this transaction.'));
views.documents = () => liveHeading('Coordination / 02', 'Documents', 'Evidence and documents recorded for the selected engagement.', btn('record', 'Transaction record')) + recordNav('documents') + (liveSelected ? liveTransactionCard() : '') + card('Document register', 'file', liveTable(['Document', 'Status', 'Date recorded', 'Responsible party'], liveDocuments, 'No documents recorded for this transaction.')) + '<div class="callout">Document receipt is not equivalent to independent verification or technical certification.</div>';
views.issues = () => liveHeading('Coordination / 03', 'Issues & actions', 'Documenting discrepancies and coordinating follow-up.', btn('record', 'Transaction record')) + recordNav('issues') + (liveSelected ? liveTransactionCard() : '') + card('Issue register', 'alert', liveTable(['Issue', 'Responsible party', 'Next action', 'Follow-up date', 'Status'], liveIssues, 'No issues recorded for this transaction.'));
views.changes = () => liveHeading('Coordination / 03', 'When Something Changes', 'A structured way to manage changes, delays and other issues during a transaction.') + (liveIssues.length ? card('Current follow-up actions', 'alert', liveTable(['Issue', 'Responsible party', 'Next action', 'Follow-up date', 'Status'], liveIssues, 'No changes recorded.')) : '<div class="callout">There are no open issues in the selected transaction.</div>') + refChanges(false);
views.providers = () => liveHeading('Workspace / 03', 'Provider network', 'Organizations and counterparties currently recorded in the workspace.') + card('Organization register', 'building', liveTable(['Organization', 'Type', 'Location', 'Evidence state', 'Details'], liveWorkspace.organizations.map(item => ['<strong>' + liveEscape(item.name) + '</strong>', liveEscape(item.phase1_type || item.organization_type || 'Other'), liveEscape(item.country || 'Not recorded'), st(liveEscape(liveStatus(item.phase1_status || 'under_review'))), '<a class="link" href="/admin/organizations" target="_top">Open organizations ' + icon('arrow') + '</a>']), 'No organizations are recorded yet.'));
const liveRequestRegister = () => liveHeading('Workspace / 04', 'Requests', 'Live enquiries and service requests received by the workspace.') + card('Request register', 'clipboard', liveTable(['Request', 'Type', 'Company / contact', 'Product', 'Status'], liveWorkspace.enquiries.map(item => ['<strong>' + liveEscape(item.id.slice(0, 8)) + '</strong><span class="small muted">' + liveDate(item.created_at) + '</span>', liveEscape(liveStatus(item.type)), liveEscape(item.company || item.name), liveEscape(item.product || 'Not specified'), st(liveEscape(liveStatus(item.status)))]), 'No requests have been received yet.'), '<a class="link" href="/admin/enquiries" target="_top">Manage enquiries ' + icon('arrow') + '</a>') + '<div class="callout">Requests shown here come from authenticated workspace enquiries.</div>';
const liveFeeCopy = () => '<div class="ref-note fee-copy">' + ['Every engagement is scoped before work begins. Our fees reflect the requirements, complexity and coordination involved, not simply the value of the goods being traded.', 'We use fixed fees for defined assessments and provider requests, and project-based fees for transaction execution coordination. Ongoing support can be arranged through defined coordination retainers.', 'Any external costs, including inspections, laboratory testing, travel and other third-party services, are identified separately and agreed with you in advance.'].map(text => '<p>' + L(text) + '</p>').join('') + '</div>';
const liveServiceScope = () => section('Service scope') + '<div class="grid two">' + serviceFields.map(([title, rows]) => card(title, 'clipboard', '<div class="card-body"><dl class="service-details">' + rows.map(([label, text]) => '<div><dt>' + label + '</dt><dd>' + text + '</dd></div>').join('') + '</dl></div>')).join('') + '</div>';
views.requests = () => liveRequestRegister() + liveServiceScope() + section('How Our Fees Work') + refFees() + liveFeeCopy();
// The corridors page is static; swap its prototype heading (and "illustrative" notice) for the live one.
const prototypeCorridors = views.corridors;
views.corridors = () => prototypeCorridors().replace(head('Reference / Guidance', 'Trade corridors & sectors', 'Current commercial focus and future expansion'), liveHeading('Reference / Guidance', 'Trade corridors & sectors', 'Current commercial focus and future expansion'));
views.reports = () => liveHeading('Reference / Reporting', 'Coordination summary', 'A live summary derived from workspace records.') + liveStats() + '<div class="grid two">' + card('Milestone status distribution', 'chart', '<div class="card-body bars">' + ['Complete', 'In Progress', 'Pending', 'Scheduled', 'Outstanding'].map(name => {
  const count = liveWorkspace.milestones.filter(item => liveStatus(item.phase1_status || item.status) === name).length;
  const width = liveWorkspace.milestones.length ? count / liveWorkspace.milestones.length * 100 : 0;
  return '<div class="bar-row"><span>' + name + '</span><div class="bar-track"><span style="width:' + width + '%"></span></div><strong>' + count + '</strong></div>';
}).join('') + '<p class="small muted">Counts for the selected transaction.</p></div>') + card('Document status distribution', 'file', '<div class="card-body bars">' + ['Received', 'Pending', 'Under Review', 'Rejected'].map(name => {
  const count = liveWorkspace.documents.filter(item => liveStatus(item.review_status) === name).length;
  const width = liveWorkspace.documents.length ? count / liveWorkspace.documents.length * 100 : 0;
  return '<div class="bar-row"><span>' + name + '</span><div class="bar-track"><span style="width:' + width + '%"></span></div><strong>' + count + '</strong></div>';
}).join('') + '<p class="small muted">Counts for the selected transaction.</p></div>') + '</div>';
views.help = () => liveHeading('Reference / Guidance', 'Help & scope', 'How to use this workspace and interpret the records displayed.') + '<div class="grid two">' + card('Workspace guidance', 'help', '<div class="help"><details open><summary>Are transaction records live?</summary><p>Yes. Transaction, milestone, document, issue, organization and enquiry records on the operational pages are read from your authenticated Supabase workspace.</p></details><details><summary>What does a status mean?</summary><p>Each status reflects the current recorded state of an individual item, not a universal provider certification.</p></details><details><summary>Where can I update records?</summary><p>Use the linked administration pages to manage transactions, organizations, enquiries and requirements.</p></details></div>') + card('Service boundaries', 'shield', '<div class="card-body"><p class="muted">Evidence and guidance content describes the coordination scope. It does not imply independent certification, guaranteed availability or commercial terms.</p><a class="link" href="/admin" target="_top">Open operations administration ' + icon('arrow') + '</a></div>') + '</div>';
views.evidence = () => {
  const evidenceLink = '<div class="callout">Evidence records for a selected transaction can be managed in the authenticated administration pages.</div><a class="link" href="/admin/evidence" target="_top">Open evidence records ' + icon('arrow') + '</a>';
  return liveHeading('Reference / Evidence', 'What We Check and How We Check It', 'A layered, evidence-based approach to understand providers, products and transaction readiness.') + refChecks() + '<div class="ref-note"><strong>' + L('Evidence legend') + '</strong><p>' + L('Provider statement ≠ direct check ≠ specialist finding. No blanket certification.') + '</p></div>' + evidenceLink;
};
views.fees = () => liveHeading('Reference / Fees', 'How Our Fees Work', 'Every engagement is scoped before work begins.') + refFees() + liveFeeCopy();
}
translations['Setup required'] = ['يلزم الإعداد', 'Kurulum gerekli'];
translations['The database schema is out of date. Run every migration in supabase/migrations, then reload.'] = ['مخطط قاعدة البيانات غير محدّث. شغّل جميع الترحيلات في supabase/migrations ثم أعد التحميل.', 'Veritabanı şeması güncel değil. supabase/migrations içindeki tüm geçişleri çalıştırın ve sayfayı yenileyin.'];
translations['Workspace records could not be loaded. Try again shortly.'] = ['تعذر تحميل سجلات مساحة العمل. حاول مرة أخرى بعد قليل.', 'Çalışma alanı kayıtları yüklenemedi. Kısa süre sonra yeniden deneyin.'];
translations['Sign in'] = ['تسجيل الدخول', 'Giriş yap'];
translations['Sign out'] = ['تسجيل الخروج', 'Oturumu kapat'];
translations['Administration'] = ['الإدارة', 'Yönetim'];
translations['Live · Supabase'] = ['مباشر · Supabase', 'Canlı · Supabase'];
translations['Supabase connected'] = ['Supabase متصل', 'Supabase bağlandı'];
translations['Supabase not connected'] = ['Supabase غير متصل', 'Supabase bağlı değil'];
translations['Connected workspace'] = ['مساحة عمل متصلة', 'Bağlı çalışma alanı'];
translations['Waiting for Supabase'] = ['بانتظار Supabase', 'Supabase bekleniyor'];
translations['Live workspace'] = ['مساحة العمل المباشرة', 'Canlı çalışma alanı'];
translations['Workspace'] = ['مساحة العمل', 'Çalışma alanı'];
translations['Authenticated · Supabase'] = ['مصادق عليه · Supabase', 'Kimliği doğrulanmış · Supabase'];
translations['Configure Supabase to load live records · V1.3'] = ['قم بإعداد Supabase لتحميل السجلات المباشرة · V1.3', 'Canlı kayıtlar için Supabase yapılandırın · V1.3'];
const renderWorkspace = render;
render = function() {
  renderWorkspace();
  if (liveMode) {
  const badge = document.querySelector('.demo-tag');
  if (badge) badge.textContent = liveWorkspace.problem ? 'Setup required' : liveWorkspace.connected ? 'Supabase connected' : 'Supabase not connected';
  [
    ['a[href="#transactions"] .num', liveTransactions.length],
    ['a[href="#issues"] .num', liveWorkspace.issues.filter(item => !['resolved', 'closed'].includes(String(item.status).toLowerCase())).length]
  ].forEach(([selector, count]) => {
    const countBadge = sidebar.querySelector(selector);
    if (!countBadge) return;
    if (count) countBadge.textContent = String(count);
    else countBadge.remove();
  });
  const workspaceLabel = document.querySelector('.space-label span');
  if (workspaceLabel) workspaceLabel.textContent = liveWorkspace.connected ? 'Connected workspace' : 'Waiting for Supabase';
  const bottom = document.querySelector('.side-bottom');
  if (bottom) {
    bottom.querySelector('strong').textContent = liveWorkspace.connected ? 'Live workspace' : 'Workspace';
    bottom.querySelector('.small').textContent = liveWorkspace.connected ? 'Authenticated · Supabase' : 'Waiting for Supabase';
  }
  const footer = main.querySelector('.footer');
  if (footer) {
    footer.firstElementChild.textContent = '© GlobxLink · Coordination workspace';
    footer.lastElementChild.textContent = liveWorkspace.connected ? 'Live Supabase records · V1.3' : 'Configure Supabase to load live records · V1.3';
  }
  }
  if (!selector.querySelector('option[value="fr"]')) {
    const frenchOption = document.createElement('option');
    frenchOption.value = 'fr';
    frenchOption.lang = 'fr';
    frenchOption.textContent = 'Français';
    selector.append(frenchOption);
  }
  selector.value = lang;
  translatePage();
  const actions = document.querySelector('.top-actions');
  if (actions && !actions.querySelector('.session')) {
    const session = document.createElement('form');
    session.className = 'session';
    session.method = 'post';
    session.action = '/logout';
    session.target = '_top';
    const who = liveWorkspace.account ? (liveWorkspace.account.name || liveWorkspace.account.email || '') : '';
    session.innerHTML = (who ? '<span class="session-user" title="' + liveEscape(who) + '">' + liveEscape(who) + '</span>' : '')
      + (liveCanManage ? '<a class="session-link" href="/admin" target="_top">' + liveEscape(t('Administration')) + '</a>' : '')
      + (liveWorkspace.account ? '<button type="submit" class="session-button">' + liveEscape(t('Sign out')) + '</button>' : '<a class="session-button session-signin" href="/login?next=%2Fworkspace" target="_top">' + liveEscape(t('Sign in')) + '</a>');
    actions.append(session);
  } else if (actions) {
    const link = actions.querySelector('.session-link');
    if (link) link.textContent = t('Administration');
    const button = actions.querySelector('.session-button');
    if (button) button.textContent = t(liveWorkspace.account ? 'Sign out' : 'Sign in');
  }
};
const sessionStyle = document.createElement('style');
sessionStyle.textContent = '.session{display:flex;align-items:center;gap:8px;margin:0;min-width:0}.session-user{font-size:12px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.85}.session-link,.session-button{font:inherit;font-size:12px;font-weight:700;border:1px solid var(--line,#dbe7f2);background:#fff;color:var(--navy,#0b296c);border-radius:8px;padding:7px 10px;cursor:pointer;text-decoration:none;white-space:nowrap}.session-button:hover,.session-link:hover{background:#eef7ff}@media(max-width:760px){.session-user,.session-link{display:none}}';
document.head.append(sessionStyle);`;
}
