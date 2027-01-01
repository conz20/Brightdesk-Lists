const $ = (id) => document.getElementById(id);
const t = (key) => window.BrightdeskI18n.t(key);
// True the first time Lists opens, before anybody has chosen a language.
let firstLanguageChoice = false;
const defaults = {
  lists: { title: 'My lists', lists: [] }
};
const fullCatalog = window.BrightdeskAppCatalog || [];
const launchAppId = window.brightdesk.launchAppId || null;
const catalog = fullCatalog;
const installableCatalog = catalog.filter(item => item.availability === 'available');
const state = {
  app: launchAppId || 'lists', view: 'workspace', docs: structuredClone(defaults),
  ribbonTab: 'home',
  installedApps: [], setupComplete: false,
  languageCatalog: [], installedLanguagePacks: [], spellCheckerLanguages: [], usesNativeMacSpellChecker: false,
  displayLanguage: 'en-AU', proofingLanguage: 'en-AU',
  installedDictionaries: [], dictionaryCatalogue: [], selectedDictionary: localStorage.getItem('brightdesk-selected-dictionary') || '',
  languageCatalogue: [], computerLanguages: null, computerLanguage: null, fontFamilies: [], typingFont: localStorage.getItem('brightdesk-typing-font') || ''
};
const commonJsonStorage = window.BrightdeskCommonLibs;
if (!commonJsonStorage) throw new Error('Brightdesk common storage helper was not loaded.');

function clone(value) { return commonJsonStorage.cloneJsonValue(value); }
function activeDoc() { return state.docs[state.app]; }
function setStatus(message) {
  if (window.BrightdeskFrame?.isStarted()) window.BrightdeskFrame.showMessage(message);
  else $('save-status').textContent = message;
}
function persist() {
  // The separate Brightdesk Lists window has the AutoSave switch. Everywhere else changes are always saved.
  if (window.BrightdeskFrame?.isStarted()) return window.BrightdeskFrame.changed();
  return storeDocuments();
}
function storeDocuments() {
  try {
    commonJsonStorage.writeJsonValue(localStorage, 'brightdesk-docs-v3', state.docs);
    setStatus('Saved on this device');
    return true;
  } catch (error) { setStatus('Could not save locally'); console.error(error); return false; }
}
function loadLocal() {
  try {
    const stored = commonJsonStorage.readJsonValue(localStorage, 'brightdesk-docs-v3', {
      fallbackKeys: ['brightdesk-docs-v2'],
      fallbackValue: null
    });
    if (stored && typeof stored === 'object') state.docs = { ...clone(defaults), ...stored };
    const appSetup = commonJsonStorage.readJsonValue(localStorage, 'brightdesk-app-setup-v1', { fallbackValue: null });
    if (appSetup && Array.isArray(appSetup.installedApps)) {
      state.installedApps = launchAppId ? [launchAppId] : appSetup.installedApps.filter(id => installableCatalog.some(item => item.id === id));
      state.setupComplete = launchAppId ? true : appSetup.setupComplete === true && state.installedApps.length > 0;
    } else {
      // Fresh installs start with every app that is already bundled in Brightdesk.
      // Users should not have to complete a second app-selection wizard after setup.
      state.installedApps = launchAppId ? [launchAppId] : installableCatalog.map(item => item.id);
      state.setupComplete = state.installedApps.length > 0;
      if (!launchAppId) saveAppSetup();
    }
    if (launchAppId) { state.app = launchAppId; state.view = 'workspace'; }
    else if (!installedApp(state.app)) state.app = state.installedApps[0] || 'lists';
    firstLanguageChoice = !localStorage.getItem('brightdesk-display-language');
    state.displayLanguage = localStorage.getItem('brightdesk-display-language') || 'en-AU';
    state.proofingLanguage = localStorage.getItem('brightdesk-proofing-language') || state.displayLanguage;
  } catch (error) { console.warn('Local project or app settings could not be read.', error); state.installedApps = [launchAppId]; state.setupComplete = true; state.app = launchAppId; state.view = 'workspace'; }
}
function saveAppSetup() {
  commonJsonStorage.writeJsonValue(localStorage, 'brightdesk-app-setup-v1', { installedApps: state.installedApps, setupComplete: state.setupComplete });
}
function installedApp(id) { return state.installedApps.includes(id) || ['todo','lists','forms','planner','database','loop'].includes(id); }

function renderRibbonTabs() {
  const tabs = $('ribbon-tabs'); tabs.innerHTML = '';
  const productTabs = window.BrightdeskFrame?.isStarted() ? window.BrightdeskProductWindow.tabs : [['home', t('ribbon.home')]];
  productTabs.forEach(([tabKey, tab]) => {
    const button = document.createElement('button'); button.className = 'ribbon-tab'; button.textContent = tab;
    button.setAttribute('role', 'tab'); button.setAttribute('aria-selected', String(state.ribbonTab === tabKey));
    button.classList.toggle('active', state.ribbonTab === tabKey);
    button.addEventListener('click', () => { state.ribbonTab = tabKey; renderToolbar(); }); tabs.append(button);
  });
}
function renderToolbar() {
  const toolbar = $('toolbar'); toolbar.innerHTML = ''; renderRibbonTabs();
  if (!window.BrightdeskFrame?.isStarted()) return;
  toolbar.hidden = false;
  $('ribbon-tabs').hidden = false;
  window.BrightdeskProductWindow.renderRibbon(toolbar, state.ribbonTab);
}

let selectedListId = null;
let listQuery = '';
let listStatusFilter = '';
let nativeListSearchCache=null,nativeListSearchPending=null,nativeListSearchToken=0;
function allLists() { const doc = activeDoc(); if (!Array.isArray(doc.lists)) doc.lists = []; return doc.lists; }
function currentList() { return allLists().find(list => list.id === selectedListId) || null; }
function invalidateNativeListSearch(){nativeListSearchToken++;nativeListSearchCache=null;nativeListSearchPending=null;}
function saveLists() { invalidateNativeListSearch(); persist(); const status = $('lists-status'); if (status) status.textContent = 'Saved on this device'; }
function renderListsWorkspace() {
  const lists = allLists();
  if (!selectedListId || !lists.some(list => list.id === selectedListId)) selectedListId = lists[0]?.id || null;
  const sidebar = $('lists-sidebar-items'); sidebar.innerHTML = '';
  lists.forEach(list => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'lists-side-item' + (list.id === selectedListId ? ' active' : '');
    button.textContent = list.title; button.addEventListener('click', () => { invalidateNativeListSearch(); selectedListId = list.id; renderListsWorkspace(); }); sidebar.append(button);
  });
  const list = currentList();
  $('lists-empty').hidden = Boolean(list);
  $('lists-detail').hidden = !list;
  if (!list) { $('lists-title').textContent = 'Your lists'; $('lists-record-count').textContent = '0 records'; if (window.BrightdeskFrame?.isStarted()) window.BrightdeskProductWindow.arrange(); return; }
  window.BrightdeskDocumentText.paint($('lists-detail'), list);
  // The menus beside the sort choices show the same font and size, in every language.
  window.BrightdeskDocumentText.showChoice(document.querySelector('select[data-font-menu="font"]'), window.BrightdeskDocumentText.normalizeFont(list.fontFamily));
  window.BrightdeskDocumentText.showChoice(document.querySelector('select[data-font-menu="size"]'), window.BrightdeskDocumentText.normalizeSize(list.fontSize));
  $('lists-title').textContent = list.title;
  $('lists-description').textContent = list.description || 'Keep your records organised in one place.';
  const columns = window.BrightdeskListsLook.columns(list);
  const cacheMatches=nativeListSearchCache&&nativeListSearchCache.listId===list.id&&nativeListSearchCache.query===listQuery;
  const pendingMatches=nativeListSearchPending&&nativeListSearchPending.listId===list.id&&nativeListSearchPending.query===listQuery;
  const matchedItemIds=pendingMatches?[]:(cacheMatches?nativeListSearchCache.itemIds:undefined);
  const matchingItems=window.BrightdeskListsService.filterItems(list,{query:listQuery,status:listStatusFilter},matchedItemIds);
  const filtered=window.BrightdeskListsLook.items(list,matchingItems);
  $('lists-record-count').textContent = pendingMatches ? 'Searching locally…' : `${filtered.length} of ${list.items.length} records`;
  const table = $('lists-table'); table.innerHTML = '';
  const head = document.createElement('thead'), headRow = document.createElement('tr');
  columns.forEach(column => { const th = document.createElement('th'); th.textContent = column.name; headRow.append(th); });
  const actionsHead = document.createElement('th'); actionsHead.textContent = 'Actions'; headRow.append(actionsHead); head.append(headRow); table.append(head);
  const body = document.createElement('tbody');
  filtered.forEach(item => {
    const tr = document.createElement('tr');
    columns.forEach(column => { const td = document.createElement('td'); td.textContent = window.BrightdeskListsService.show(column, item.values[column.id]); tr.append(td); });
    const actions = document.createElement('td');
    const edit = document.createElement('button'); edit.type='button'; edit.className='lists-row-action'; edit.textContent='Edit'; edit.addEventListener('click',()=>openListRecordForm(item)); actions.append(edit);
    const remove = document.createElement('button'); remove.type='button'; remove.className='lists-row-action danger'; remove.textContent='Delete'; remove.addEventListener('click',()=>{const next=window.BrightdeskListsService.deleteItem(list,item.id);replaceCurrentList(next);window.BrightdeskFrame?.showMessage?.('Moved to the recycle bin');}); actions.append(remove);
    tr.append(actions); body.append(tr);
  });
  if (!filtered.length) { const tr=document.createElement('tr'),td=document.createElement('td'); td.colSpan=columns.length+1; td.className='lists-no-records'; td.textContent=pendingMatches?'Searching locally…':(list.items.length?'No records match these filters.':'No records yet. Add your first record above.'); tr.append(td); body.append(tr); }
  table.append(body);
  const columnSelect=$('lists-sort-column'); columnSelect.innerHTML='';
  list.columns.forEach(column=>{const option=document.createElement('option');option.value=column.id;option.textContent=column.name;columnSelect.append(option);});
  if (window.BrightdeskFrame?.isStarted()) window.BrightdeskProductWindow.arrange();
}
function replaceCurrentList(next) { const lists=allLists(),i=lists.findIndex(item=>item.id===next.id); if(i>=0)lists[i]=next; saveLists(); renderListsWorkspace(); }
function createBrightdeskList(event) {
  event.preventDefault();
  try { const title=$('lists-new-name').value; const description=$('lists-new-description').value; const list=window.BrightdeskListsService.createList({title,description}); allLists().push(list); selectedListId=list.id; $('lists-new-list-form').reset(); saveLists(); renderListsWorkspace(); }
  catch(error) { $('lists-status').textContent=error.message; }
}
function openListRecordForm(item=null) {
  const list=currentList(); if(!list)return;
  const form=$('lists-record-form'); form.innerHTML='';
  list.columns.forEach(column=>{
    const label=document.createElement('label'); label.className='lists-field'; label.textContent=column.name;
    const parts=window.BrightdeskListsFields.make(column,item?item.values[column.id]??'':undefined,list); parts[0].name=column.id; label.append(...parts); form.append(label);
  });
  const save=document.createElement('button');save.type='submit';save.className='primary';save.textContent=item?'Save changes':'Add record';form.append(save);
  const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary';cancel.textContent='Cancel';cancel.addEventListener('click',()=>{form.hidden=true;});form.append(cancel);
  form.oninput=form.onchange=null;window.BrightdeskListsItems?.watchForm(form,list);
  form.dataset.itemId=item?.id||'';form.hidden=false;
}
function saveListRecord(event) {
  event.preventDefault();const list=currentList();if(!list)return;
  try { const values={};list.columns.forEach(column=>{values[column.id]=window.BrightdeskListsFields.read($('lists-record-form').elements.namedItem(column.id));});
    const itemId=$('lists-record-form').dataset.itemId;
    const next=itemId?window.BrightdeskListsService.updateItem(list,itemId,{values}):window.BrightdeskListsService.addItem(list,{values},{folder:window.BrightdeskListsLook.now.folder});
    $('lists-record-form').hidden=true;replaceCurrentList(next);
  } catch(error) {$('lists-status').textContent=error.message;window.BrightdeskListsItems?.showProblem($('lists-record-form'),error.message);}
}
function addBrightdeskListColumn(event) {
  event.preventDefault();const list=currentList();if(!list)return;
  try { const name=$('lists-column-name').value;const type=$('lists-column-type').value;const options=$('lists-column-options').value.split(',').map(v=>v.trim()).filter(Boolean);
    const next=window.BrightdeskListsService.addColumn(list,{name,type,options,...window.BrightdeskProductWindow?.readCalculation?.(),currency:$('lists-column-currency').value,required:$('lists-column-required').checked});$('lists-column-form').reset();window.BrightdeskListsItems?.showProblem($('lists-column-form'),'');replaceCurrentList(next);
  } catch(error) {$('lists-status').textContent=error.message;window.BrightdeskListsItems?.showProblem($('lists-column-form'),error.message);}
}
async function renameCurrentList() { const list=currentList();if(!list)return;const title=window.BrightdeskFrame?.isStarted()?await window.BrightdeskFrame.ask('List name',list.title):prompt('List name',list.title);if(title===null)return;try{replaceCurrentList(window.BrightdeskListsService.renameList(list,title));}catch(error){$('lists-status').textContent=error.message;} }
function deleteCurrentList() { const list=currentList();if(!list||!confirm(`Move the list “${list.title}” and its items to the recycle bin?`))return;const lists=allLists();activeDoc().listBin=[...(activeDoc().listBin||[]),{list,at:new Date().toISOString()}];activeDoc().lists=lists.filter(item=>item.id!==list.id);selectedListId=null;saveLists();renderListsWorkspace(); }

function installedPack(code) { return state.installedLanguagePacks.find(pack => pack.code === code) || null; }
function proofingPack() { return installedPack(state.proofingLanguage) || installedPack(state.displayLanguage) || installedPack('en-AU'); }

// The lists somebody made: names, columns, choices, views and items.
function wordsInLists() {
  const found = new Set();
  const add = item => { if (typeof item === 'string' && item.trim()) found.add(item.trim()); };
  const walk = (value, every) => {
    if (Array.isArray(value)) return value.forEach(item => (typeof item === 'string' ? add(item) : walk(item, every)));
    if (!value || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value)) {
      if (typeof item === 'string') { if (every || /^(title|description|name|label|text|note|caption|value)$/.test(key)) add(item); }
      else walk(item, every || key === 'values');
    }
  };
  try { walk(allLists(), false); } catch { /* No lists yet. */ }
  return found;
}
function showDisplayLanguage() {
  window.BrightdeskI18n.setPacks(state.installedLanguagePacks, state.displayLanguage);
  const pack = installedPack(state.displayLanguage);
  const english = installedPack('en-AU')?.translations || {};
  // Labels such as Bold come from the language pack itself, so their English names are read from there.
  const names = Object.entries(pack?.translations || {}).filter(([key]) => /^(?:common|ribbon)\./.test(key) && english[key]);
  window.BrightdeskWindowWords.setWords(pack?.windowWords, Object.fromEntries(names.map(([key, shown]) => [shown, english[key]])), wordsInLists);
  // If the window ever stops, the message about it is in the same language.
  void window.brightdesk?.setWindowLanguage?.(state.displayLanguage)?.catch(error => console.warn('The window language could not be kept.', error));
}
// The language of this computer sets the menus, spelling, dictation and typing font the first time
// Lists opens. Only this computer's own settings are read, and nothing is sent anywhere. A setting the
// person changes themselves is remembered and never changed by this again.
const DICTATION_LANGUAGE_KEY = 'brightdesk-dictation-language';
const TYPING_FONT_KEY = 'brightdesk-typing-font';
const languageDetection = () => window.BrightdeskLanguageDetection;
function dictationLanguageCodes() {
  // The list of dictation languages is there only in a copy whose Dictate offers more than English.
  const listed = window['BrightdeskDictationLanguages']?.LANGUAGES;
  return Array.isArray(listed) && listed.length ? listed.map(language => language.code) : ['en'];
}
function spellingLanguageCodes() {
  // macOS checks spelling itself in the language of the text. Elsewhere only the dictionaries on this computer count.
  if (state.usesNativeMacSpellChecker) return state.languageCatalog.map(pack => pack.code);
  return state.installedDictionaries.map(item => item.locale);
}
async function readFontFamilies() {
  if (!window.brightdeskFonts) return [];
  try {
    // The font list on this computer. Reading it never uses the network.
    const { value } = await window.brightdeskFonts.call('getLibrary', {});
    return Array.isArray(value?.families) ? value.families : [];
  } catch { return []; }
}
function languageName(tag) {
  if (!tag) return '';
  // The language and its way of writing, without the place: "Welsh", not "Welsh (United Kingdom)".
  try { const locale = new Intl.Locale(tag); tag = locale.script ? `${locale.language}-${locale.script}` : locale.language; } catch { /* Keep the tag as it is. */ }
  try { return new Intl.DisplayNames([state.displayLanguage, 'en'], { type: 'language' }).of(tag) || tag; }
  catch { return state.languageCatalogue?.find(item => item.tag === tag)?.name || tag; }
}
function applyTypingFont() {
  document.getElementById('bd-typing-font-style')?.remove();
  document.body.classList.remove('bd-typing-font');
  // Only a font that is already on this computer. A font that needs a download is never loaded by this.
  if (!state.typingFont || !state.fontFamilies.some(item => item.family === state.typingFont && item.status === 'ready')) return;
  const usual = getComputedStyle(document.body).fontFamily;
  const style = document.createElement('style'); style.id = 'bd-typing-font-style';
  // Text the person types. Text that already has its own font keeps it.
  style.textContent = `.bd-typing-font :is([contenteditable="true"], textarea, input[type="text"], input:not([type])) { font-family: "${state.typingFont.replace(/["\\<>{};]/g, '')}", ${usual}; }`;
  document.head.append(style);
  document.body.classList.add('bd-typing-font');
}
function changeTypingFont(family, byPerson = true) {
  const ready = !family || state.fontFamilies.some(item => item.family === family && item.status === 'ready');
  if (!ready) return;
  state.typingFont = family || '';
  if (state.typingFont) localStorage.setItem(TYPING_FONT_KEY, state.typingFont); else localStorage.removeItem(TYPING_FONT_KEY);
  if (byPerson) languageDetection().markChosen(localStorage, 'font');
  applyTypingFont();
  renderLanguageManager();
}
async function useSpellingLanguage(code) {
  const pack = languageDetection().matchTag([code], state.languageCatalog.map(item => item.code));
  if (pack) {
    if (!installedPack(pack)) await window.brightdesk.installLanguagePack(pack);
    await refreshLanguageData();
    await changeProofingLanguage(pack, false);
  }
  // The exact dictionary, such as British rather than American English, when it is on this computer.
  if (state.installedDictionaries.some(item => item.locale === code)) {
    state.selectedDictionary = code;
    localStorage.setItem('brightdesk-selected-dictionary', code);
  }
}
async function followComputerLanguage({ again = false, fonts = true } = {}) {
  if (launchAppId !== 'lists') return;
  const detection = languageDetection();
  if (again) { detection.followComputerAgain(localStorage); localStorage.removeItem(DICTATION_LANGUAGE_KEY); localStorage.removeItem(TYPING_FONT_KEY); state.typingFont = ''; }
  if (!detection.needsDetection(localStorage)) return;
  // Somebody who used Lists before this change already has the languages they want. Keep them.
  if (!firstLanguageChoice && !again) {
    for (const setting of detection.SETTINGS) detection.markChosen(localStorage, setting);
  }
  const chosen = detection.readChosen(localStorage);
  if (localStorage.getItem(DICTATION_LANGUAGE_KEY)) chosen.dictation = true;
  const computer = state.computerLanguages || { languages: [...(navigator.languages || [navigator.language])], region: '' };
  const result = detection.detectLanguageChoices({
    systemLanguages: computer.languages, region: computer.region, catalogue: state.languageCatalogue,
    menuLanguages: state.languageCatalog.map(pack => pack.code), spellingLanguages: spellingLanguageCodes(),
    dictationLanguages: dictationLanguageCodes(), fontFamilies: state.fontFamilies
  });
  state.computerLanguage = result;
  const changes = detection.applyDetected(result, chosen);
  if (changes.menu && changes.menu !== state.displayLanguage) await changeDisplayLanguage(changes.menu, false);
  // Without a dictionary here, the text is still marked as written in the computer's language, as before.
  const textLanguage = changes.spelling || (!chosen.spelling && !result.menu.fallback ? result.menu.code : null);
  if (textLanguage) await useSpellingLanguage(textLanguage);
  if (changes.dictation) localStorage.setItem(DICTATION_LANGUAGE_KEY, changes.dictation);
  // Before the fonts are listed there is no font to choose yet. The next call finishes the job.
  if (!fonts) return;
  if (changes.font) changeTypingFont(changes.font, false);
  detection.markDetected(localStorage, result);
}
function renderComputerLanguageStatus() {
  const result = state.computerLanguage;
  const notes = [];
  if (result) {
    const name = languageName(result.language || result.detected);
    if (result.menu.fallback) notes.push(t('language.menuFallback').replace('{name}', name));
    if (!result.dictation.available) notes.push(t('language.dictationUnavailable').replace('{name}', name));
  }
  $('computer-language-status').textContent = notes.join(' ');
}
function renderTypingFontSetting() {
  const select = $('typing-font'); if (!select) return;
  select.innerHTML = '';
  select.append(new Option(t('language.typingFontUsual'), ''));
  const language = languageDetection().matchTag([state.proofingLanguage, state.displayLanguage], (state.languageCatalogue || []).map(item => item.tag));
  const writingSystems = state.languageCatalogue?.find(item => item.tag === language)?.writingSystems || ['Latin'];
  const suits = family => family.status === 'ready' && Array.isArray(family.scripts) && writingSystems.every(system => family.scripts.includes(system));
  const families = state.fontFamilies.filter(family => suits(family) || family.family === state.typingFont);
  for (const family of families) select.append(new Option(family.family, family.family));
  select.value = state.typingFont || '';
  const { suggestion } = languageDetection().fontFor(writingSystems, state.fontFamilies, language);
  $('typing-font-status').textContent = suggestion ? t('language.fontSuggestion').replace('{name}', languageName(language)).replace('{name2}', suggestion) : '';
}
async function refreshLanguageData() {
  const data = await window.brightdesk.listLanguagePacks();
  state.languageCatalog = data.available || [];
  state.installedLanguagePacks = data.installed || [];
  state.spellCheckerLanguages = data.spellCheckerLanguages || [];
  state.usesNativeMacSpellChecker = data.usesNativeMacSpellChecker === true;
  state.languageCatalogue = Array.isArray(data.catalogue) ? data.catalogue : [];
  if (data.computer) state.computerLanguages = data.computer;
  if (!installedPack(state.displayLanguage)) state.displayLanguage = 'en-AU';
  if (!installedPack(state.proofingLanguage)) state.proofingLanguage = state.displayLanguage;
  showDisplayLanguage();

  try { await window.brightdesk.setProofingLanguage(state.proofingLanguage); } catch (error) { console.warn('Could not configure the proofing dictionary.', error); }
  localStorage.setItem('brightdesk-display-language', state.displayLanguage);
  localStorage.setItem('brightdesk-proofing-language', state.proofingLanguage);
}
function languageCard(pack, installed) {
  const card = document.createElement('article'); card.className = 'app-card language-card';
  const header = document.createElement('div'); header.className = 'app-card-header';
  const icon = document.createElement('span'); icon.className = 'language-code-mark'; icon.textContent = pack.code.split('-')[0].toUpperCase();
  const heading = document.createElement('div'); heading.className = 'app-card-heading';
  const name = document.createElement('b'); name.textContent = pack.name;
  const subtitle = document.createElement('small'); subtitle.textContent = `${pack.nativeName} · ${pack.code}`;
  heading.append(name, subtitle); header.append(icon, heading);
  const description = document.createElement('p'); description.textContent = installed ? t('language.installed') : t('language.install');
  const footer = document.createElement('div'); footer.className = 'app-card-footer';
  const stateLabel = document.createElement('span'); stateLabel.className = installed ? 'app-state installed' : 'app-state';
  stateLabel.textContent = pack.code === 'en-AU' ? 'Default · protected' : (installed ? 'Installed · protected' : ''); footer.append(stateLabel);
  if (installed) {
    // Installed language resources are bundled catalogue data and remain read-only.
  } else {
    const install = document.createElement('button'); install.className = 'primary small-action'; install.textContent = t('language.install');
    install.addEventListener('click', () => installLanguagePack(pack.code)); footer.append(install);
  }
  card.append(header, description, footer); return card;
}
function renderLanguageManager() {
  const installedGrid = $('installed-language-grid'), availableGrid = $('available-language-grid');
  installedGrid.innerHTML = ''; availableGrid.innerHTML = '';
  const display = $('display-language'), proofing = $('proofing-language');
  display.innerHTML = ''; proofing.innerHTML = '';
  const displayPlaceholder = document.createElement('option'); displayPlaceholder.value = ''; displayPlaceholder.textContent = t('language.selectDisplay'); display.append(displayPlaceholder);
  const proofingPlaceholder = document.createElement('option'); proofingPlaceholder.value = ''; proofingPlaceholder.textContent = t('language.selectProofing'); proofing.append(proofingPlaceholder);
  // All languages are in the list. Choosing one that is not installed yet installs it.
  for (const pack of [...state.languageCatalog].sort((left, right) => left.nativeName.localeCompare(right.nativeName))) {
    const displayOption = document.createElement('option'); displayOption.value = pack.code; displayOption.textContent = pack.nativeName; displayOption.lang = pack.code; display.append(displayOption);
  }
  for (const pack of state.installedLanguagePacks) {
    const proofingOption = document.createElement('option'); proofingOption.value = pack.code; proofingOption.textContent = `${pack.nativeName} (${pack.code})`; proofing.append(proofingOption);
    installedGrid.append(languageCard(pack, true));
  }
  display.value = state.displayLanguage; proofing.value = state.proofingLanguage;
  const installedCodes = new Set(state.installedLanguagePacks.map(pack => pack.code));
  state.languageCatalog.filter(pack => !installedCodes.has(pack.code)).forEach(pack => availableGrid.append(languageCard(pack, false)));
  if (!availableGrid.children.length) {
    const empty = document.createElement('p'); empty.className = 'language-empty'; empty.textContent = t('language.allInstalled'); availableGrid.append(empty);
  }
  $('proofing-status').textContent = state.usesNativeMacSpellChecker ? t('language.proofingNative') : (state.spellCheckerLanguages.includes(proofingPack()?.proofingCode || state.proofingLanguage) ? t('language.proofingSupported') : t('language.proofingUnavailable'));
  renderTypingFontSetting();
  renderComputerLanguageStatus();
  window.BrightdeskI18n.localizeStaticElements($('language-manager'));
  renderDictionaryManager();
}
async function refreshDictionaries() {
  const [installed, catalogue] = await Promise.all([
    window.brightdesk.listDictionaries(),
    window.brightdesk.listDictionaryCatalogue()
  ]);
  state.installedDictionaries = installed;
  state.dictionaryCatalogue = catalogue;
  if (!state.installedDictionaries.some(item => item.locale === state.selectedDictionary)) {
    const matching = state.installedDictionaries.find(item => item.locale.toLowerCase() === state.proofingLanguage.toLowerCase());
    state.selectedDictionary = matching?.locale || state.installedDictionaries[0]?.locale || '';
  }
  localStorage.setItem('brightdesk-selected-dictionary', state.selectedDictionary);
}
function renderDictionaryManager() {
  const grid = $('installed-dictionary-grid');
  const select = $('proofing-dictionary');
  if (!grid || !select) return;
  grid.innerHTML = ''; select.innerHTML = '';
  const placeholder = document.createElement('option'); placeholder.value = '';
  placeholder.textContent = state.installedDictionaries.length ? 'Choose a spelling dictionary' : 'No dictionaries installed';
  select.append(placeholder);
  for (const item of state.installedDictionaries) {
    const option = document.createElement('option'); option.value = item.locale;
    option.textContent = `${item.nativeName} (${item.locale})`; select.append(option);
    const card = document.createElement('article'); card.className = 'app-card language-card';
    const header = document.createElement('div'); header.className = 'app-card-header';
    const mark = document.createElement('span'); mark.className = 'language-code-mark'; mark.textContent = item.locale.split('-')[0].toUpperCase();
    const heading = document.createElement('div'); heading.className = 'app-card-heading';
    const name = document.createElement('b'); name.textContent = item.name;
    const subtitle = document.createElement('small'); subtitle.textContent = `${item.nativeName} · ${item.locale}`;
    heading.append(name, subtitle); header.append(mark, heading);
    const description = document.createElement('p'); description.textContent = `Licence: ${item.license} · Engine: ${item.engine}`;
    const source = document.createElement('small'); source.className = 'dictionary-source'; source.textContent = `Source: ${item.sourceUrl}`;
    const footer = document.createElement('div'); footer.className = 'app-card-footer';
    const status = document.createElement('span'); status.className = 'app-state installed'; status.textContent = 'Installed · protected'; footer.append(status);
    card.append(header, description, source, footer); grid.append(card);
  }
  select.value = state.selectedDictionary;
  $('dictionary-status').textContent = state.installedDictionaries.length
    ? `${state.installedDictionaries.length} spelling dictionary/dictionaries installed. The built-in OS spell checker remains available too.`
    : 'No separate dictionaries installed yet. Install one from the catalogue or import a compatible .bddict bundle.';
  renderAvailableDictionaryCatalogue();
  renderToolbar();
}

function renderAvailableDictionaryCatalogue() {
  const grid = $('available-dictionary-grid');
  const search = $('dictionary-search');
  const count = $('dictionary-catalogue-count');
  if (!grid || !search || !count) return;
  const query = search.value.trim().toLocaleLowerCase();
  const matching = state.dictionaryCatalogue.filter(item =>
    `${item.name} ${item.nativeName} ${item.locale} ${item.license}`.toLocaleLowerCase().includes(query)
  );
  const visible = query ? matching.slice(0, 30) : matching.slice(0, 18);
  grid.innerHTML = '';
  count.textContent = query
    ? `${matching.length} matching dictionaries${matching.length > visible.length ? ` · showing first ${visible.length}` : ''}`
    : `Showing ${visible.length} of ${matching.length} dictionaries. Search to find more.`;

  for (const item of visible) {
    const card = document.createElement('article'); card.className = 'app-card language-card';
    const header = document.createElement('div'); header.className = 'app-card-header';
    const mark = document.createElement('span'); mark.className = 'language-code-mark'; mark.textContent = item.locale.split('-')[0].toUpperCase();
    const heading = document.createElement('div'); heading.className = 'app-card-heading';
    const name = document.createElement('b'); name.textContent = item.name;
    const subtitle = document.createElement('small'); subtitle.textContent = `${item.nativeName} · ${item.locale}`;
    heading.append(name, subtitle); header.append(mark, heading);
    const description = document.createElement('p'); description.textContent = `Licence: ${item.license} · Compatibility: Hunspell subset; advanced rules may need review`;
    const source = document.createElement('small'); source.className = 'dictionary-source'; source.textContent = `Source: ${item.upstream} · revision ${item.upstreamRevision.slice(0, 8)}`;
    const footer = document.createElement('div'); footer.className = 'app-card-footer';
    const status = document.createElement('span'); status.className = item.installed ? 'app-state installed' : 'app-state';
    status.textContent = item.installed ? 'Installed' : 'Available'; footer.append(status);
    const install = document.createElement('button'); install.className = item.installed ? 'secondary small-action' : 'primary small-action';
    install.textContent = item.installed ? 'Installed' : 'Install'; install.disabled = item.installed; install.dataset.dictionaryId = item.id;
    install.addEventListener('click', () => installCatalogueDictionary(item.id)); footer.append(install);
    card.append(header, description, source, footer); grid.append(card);
  }
  if (!visible.length) {
    const empty = document.createElement('p'); empty.className = 'language-empty'; empty.textContent = 'No dictionaries match that search.'; grid.append(empty);
  }
}

async function installCatalogueDictionary(id) {
  const item = state.dictionaryCatalogue.find(entry => entry.id === id);
  if (!item) { $('dictionary-status').textContent = 'That dictionary is not available in the catalogue.'; return; }
  const button = [...document.querySelectorAll('#available-dictionary-grid button')].find(element => element.dataset.dictionaryId === id);
  if (button) { button.disabled = true; button.textContent = 'Installing…'; }
  $('dictionary-status').textContent = `Downloading ${item.name} (${item.locale}) from its pinned open-source source…`;
  try {
    const result = await window.brightdesk.installCatalogueDictionary(id);
    await refreshDictionaries(); render();
    $('dictionary-status').textContent = `${result.name} (${result.locale}) installed. Original licence retained: ${result.license}.`;
  } catch (error) {
    if (button) { button.disabled = false; button.textContent = 'Install'; }
    $('dictionary-status').textContent = `Could not install ${item.locale}: ${error.message}`;
  }
}
// What "Check spelling" reads: the words this person wrote.
function currentDocumentText() { return [...wordsInLists()].join('\n'); }
async function checkCurrentDocumentSpelling() {
  const locale = state.selectedDictionary;
  if (!locale) { $('dictionary-status').textContent = 'Choose or install a spelling dictionary first.'; return; }
  try {
    const result = await window.brightdesk.checkSpelling({ locale, text: currentDocumentText() });
    const issues = result.misspellings || [];
    $('dictionary-status').textContent = issues.length
      ? `${issues.length} possible misspelling(s) found using ${locale}.`
      : `No possible misspellings found using ${locale}.`;
    if (!issues.length) { alert(`Spelling check complete. No possible misspellings were found using ${locale}.`); return; }
    const lines = issues.slice(0, 40).map(item => `${item.word} (${item.occurrences})${item.suggestions.length ? ` — Suggestions: ${item.suggestions.join(', ')}` : ''}`);
    const extra = issues.length > 40 ? `\n…and ${issues.length - 40} more.` : '';
    const capped = result.truncated ? '\nOnly the first 200 unique words are shown.' : '';
    alert(`Possible spelling issues (${locale}):\n\n${lines.join('\n')}${extra}${capped}\n\nThis check reports suggestions only; it does not change your document.`);
  } catch (error) { $('dictionary-status').textContent = `Spell check failed: ${error.message}`; }
}
async function openLanguageManager() {
  state.view = 'languages';
  try { await refreshLanguageData(); await refreshDictionaries(); } catch (error) { console.error(error); $('language-status').textContent = error.message; }
  render();
}
async function installLanguagePack(code) {
  try {
    await window.brightdesk.installLanguagePack(code);
    await refreshLanguageData(); render(); $('language-status').textContent = t('language.packInstalled');
  } catch (error) { $('language-status').textContent = error.message; }
}
async function changeDisplayLanguage(code, byPerson = true) {
  if (!state.languageCatalog.some(pack => pack.code === code)) return;
  if (byPerson) window.BrightdeskLanguageDetection.markChosen(localStorage, 'menu');
  if (!installedPack(code)) {
    try { await window.brightdesk.installLanguagePack(code); }
    catch (error) { renderLanguageManager(); $('language-status').textContent = error.message; return; }
  }
  state.displayLanguage = code; localStorage.setItem('brightdesk-display-language', code);
  await refreshLanguageData();
  render();
}
async function changeProofingLanguage(code, byPerson = true) {
  if (!installedPack(code)) return;
  if (byPerson) window.BrightdeskLanguageDetection.markChosen(localStorage, 'spelling');
  state.proofingLanguage = code; localStorage.setItem('brightdesk-proofing-language', code);
  const languageBase = code.split('-')[0].toLowerCase();
  const matchingDictionary = state.installedDictionaries.find(item => item.locale.toLowerCase() === code.toLowerCase()) ||
    state.installedDictionaries.find(item => item.locale.split('-')[0].toLowerCase() === languageBase);
  state.selectedDictionary = matchingDictionary ? matchingDictionary.locale : '';
  localStorage.setItem('brightdesk-selected-dictionary', state.selectedDictionary);
  const dictionarySelect = $('proofing-dictionary');
  if (dictionarySelect) dictionarySelect.value = state.selectedDictionary;
  try {
    const result = await window.brightdesk.setProofingLanguage(code);
    $('proofing-status').textContent = state.usesNativeMacSpellChecker ? t('language.proofingNative') : (result?.supported ? t('language.proofingSupported') : t('language.proofingUnavailable'));
  } catch (error) { $('proofing-status').textContent = error.message; }
}

function render() {
  window.BrightdeskI18n.localizeStaticElements();
  const languages = state.view === 'languages';
  $('language-manager').hidden = !languages;
  $('workspace').hidden = languages;
  $('top-actions').hidden = languages;
  if (languages) {
    $('save-status').textContent = t('language.title'); renderLanguageManager();
  } else {
    $('doc-title').value = activeDoc().title || defaults.lists.title;
    $('lists-wrap').hidden = false;
    document.querySelector('.document-bar').hidden = true;
    renderListsWorkspace();
    renderToolbar();
  }
  $('manage-languages').classList.toggle('active', languages);
}

$('manage-languages').addEventListener('click',openLanguageManager);
$('manage-voice-conversion').addEventListener('click', async () => {
  const button = $('manage-voice-conversion'); button.disabled = true;
  try { await window.brightdesk.openVoiceConversion(); }
  catch (error) { alert('Brightdesk Voice could not open: ' + (error?.message || 'conversion-failed')); }
  finally { button.disabled = false; }
});
$('display-language').addEventListener('change',event=>changeDisplayLanguage(event.target.value));
$('proofing-language').addEventListener('change',event=>changeProofingLanguage(event.target.value));
$('typing-font').addEventListener('change',event=>changeTypingFont(event.target.value));
$('follow-computer-language').addEventListener('click',async()=>{
  try { await followComputerLanguage({ again: true }); } catch (error) { console.warn('The language of this computer could not be used.', error); }
  render();
});
$('dictionary-search').addEventListener('input',renderAvailableDictionaryCatalogue);
$('proofing-dictionary').addEventListener('change',event=>{state.selectedDictionary=event.target.value;localStorage.setItem('brightdesk-selected-dictionary',state.selectedDictionary);renderToolbar();});
$('check-current-document').addEventListener('click',checkCurrentDocumentSpelling);
$('back-to-apps').addEventListener('click',()=>{state.view='workspace';render();});
$('doc-title').addEventListener('change',()=>{activeDoc().title=$('doc-title').value;persist();});
$('lists-new-list-form').addEventListener('submit', createBrightdeskList);
$('lists-record-form').addEventListener('submit', saveListRecord);
$('lists-add-record').addEventListener('click',()=>openListRecordForm());
$('lists-column-form').addEventListener('submit',addBrightdeskListColumn);
async function runNativeListsSearch(token,list,query) {
  const fallback=()=>{
    if(token===nativeListSearchToken&&nativeListSearchPending?.listId===list.id){
      nativeListSearchPending=null;
      renderListsWorkspace();
    }
  };
  try {
    const info=await window.brightdesk.getNativeEngineInfo();
    if(token!==nativeListSearchToken||currentList()?.id!==list.id||listQuery!==nativeListSearchPending?.query)return;
    if(info?.native!==true||Array.from(query).some(character=>character.charCodeAt(0)>127)||query.length>256){fallback();return;}
    const candidateTexts=[],candidateItemIds=[];
    let totalBytes=0;
    for(const item of list.items){
      const fields=window.BrightdeskListsService.searchFields(list,item);
      for(const raw of fields){
        const value=String(raw??'');
        if(Array.from(value).some(character=>character.charCodeAt(0)>127)){fallback();return;}
        totalBytes+=value.length;
        if(candidateTexts.length>=10_000||totalBytes>8*1024*1024){fallback();return;}
        candidateTexts.push(value);
        candidateItemIds.push(item.id);
      }
    }
    if(totalBytes<5*1024*1024||candidateTexts.length<100){fallback();return;}
    const separator=String.fromCharCode(0);
    if(candidateTexts.some(field=>field.includes(separator))){fallback();return;}
    const packedCandidates=candidateTexts.join(separator);
    if(new TextEncoder().encode(packedCandidates).length>8*1024*1024){fallback();return;}
    const matches=await window.brightdesk.searchTextMatchesPacked(query.trim(),packedCandidates);
    if(token!==nativeListSearchToken||currentList()?.id!==list.id||listQuery!==nativeListSearchPending?.query)return;
    const itemIds=[...new Set(matches.map(index=>candidateItemIds[index]).filter(Boolean))];
    nativeListSearchCache={listId:list.id,query:listQuery,itemIds};
    nativeListSearchPending=null;
    renderListsWorkspace();
  } catch {
    fallback();
  }
}
$('lists-search').addEventListener('input',event=>{
  listQuery=event.target.value;
  invalidateNativeListSearch();
  const list=currentList(),query=listQuery.trim();
  if(!list||!query||list.items.length<100||Array.from(query).some(character=>character.charCodeAt(0)>127)||query.length>256){
    renderListsWorkspace();
    return;
  }
  const token=++nativeListSearchToken;
  nativeListSearchPending={listId:list.id,query:listQuery};
  renderListsWorkspace();
  void runNativeListsSearch(token,list,query);
});
$('lists-status-filter').addEventListener('change',event=>{listStatusFilter=event.target.value;renderListsWorkspace();});
$('lists-sort-button').addEventListener('click',()=>{const list=currentList();if(!list)return;window.BrightdeskListsLook.now.sort={column:$('lists-sort-column').value,direction:$('lists-sort-direction').value};renderListsWorkspace();});
$('lists-rename').addEventListener('click',renameCurrentList);
$('lists-delete').addEventListener('click',deleteCurrentList);
$('lists-column-type').addEventListener('change',()=>{const type=$('lists-column-type').value;$('lists-column-options-wrap').hidden=type!=='choice';$('lists-column-currency-wrap').hidden=type!=='currency';$('lists-column-formula-wrap').hidden=type!=='calculated';$('lists-column-required').parentElement.hidden=type==='calculated';});
function setUpdateMessage(message, loading = false) {
  const msg = $('update-message');
  msg.hidden = false;
  if (!loading) {
    msg.textContent = message;
    return;
  }
  const spinner = document.createElement('span');
  spinner.className = 'bd-motion-spinner';
  spinner.setAttribute('aria-hidden', 'true');
  spinner.textContent = '◌';
  msg.replaceChildren(spinner, document.createTextNode(' ' + message));
}

$('updates-button').addEventListener('click', async () => {
  setUpdateMessage(t('common.updateChecking'), true);
  try {
    const result = await window.brightdesk.checkForUpdates();
    if (!result?.ok) setUpdateMessage(result?.message || 'Update checks are not configured yet.');
  } catch (error) {
    setUpdateMessage(`Update check failed: ${error.message}`);
  }
});
window.brightdesk.onUpdateState?.(updateState => {
  const loading = updateState.status === 'checking' || updateState.status === 'downloading';
  setUpdateMessage(updateState.message, loading);
  if (updateState.status === 'available') {
    const button = document.createElement('button');
    button.className = 'text-button';
    button.textContent = t('common.updateDownload');
    button.onclick = async () => {
      button.disabled = true;
      setUpdateMessage(t('common.updateDownloadStarting'), true);
      try {
        const result = await window.brightdesk.downloadUpdate();
        if (!result?.ok) throw new Error(result?.message || 'The update could not be downloaded.');
      } catch (error) {
        setUpdateMessage(t('common.updateActionFailed') + ' ' + error.message);
      }
    };
    $('update-message').append(' ', button);
  }
  if (updateState.status === 'downloaded') {
    const button = document.createElement('button');
    button.className = 'text-button';
    button.textContent = t('common.updateInstall');
    button.onclick = () => window.brightdesk.installUpdate();
    $('update-message').append(' ', button);
  }
});
loadLocal();
if (launchAppId === 'lists') window.BrightdeskProductWindow.start();
(async()=>{
  try {
    const version = await window.brightdesk.getVersion();
    if (version) { $('version-label').textContent = `Version ${version}`; $('footer-version').textContent = `Brightdesk ${version}`; }
  } catch (error) { console.warn('The desktop version could not be read.', error); }
  try { await refreshLanguageData(); } catch(error) { console.error('Language packs could not be loaded.',error); }
  try { await refreshDictionaries(); } catch(error) { console.error('Spelling dictionaries could not be loaded.',error); }
  try { await followComputerLanguage({ fonts: false }); } catch (error) { console.warn('The language of this computer could not be used.', error); }
  // Draw the work before waiting for the fonts. Listing them can take many seconds, and until the work is drawn
  // there is nothing to type in.
  render();
  state.fontFamilies = await readFontFamilies();
  applyTypingFont();
  try { await followComputerLanguage(); } catch (error) { console.warn('The language of this computer could not be used.', error); }
  // The work is already on screen, and drawing it again would interrupt someone who is typing.
  if (state.view !== 'workspace') render();
})();
