    App.State = {
    serverUnixOffset: 0, serverOffsetMs: 0, serverClockSrc: 'local', isMiniView: false, isStatsOpen: false, isRolledUp: false,
    isDragging: false, isGroupDragging: false, isStratDragging: false,
    dragOffsetX: 0, dragOffsetY: 0, clickStartX: 0, clickStartY: 0,
    draggedElement: null, activeModalState: null,
    recallTargets: {}, lastRenderedHTML: "", lastStructSig: "",
    _touchDrag: null, _groupDragEndedAt: 0,
    selectedDate: new Date(), renderMonth: 0, renderYear: 0, observers: [],
    ui: {
        panel: null, header: null, content: null, statsContainer: null,
        customCalendar: null, dialogBox: null, settingsPopup: null, checklistPopup: null,
        stratPopup: null, tradeCalcBox: null, satCalcBox: null, incomePopup: null,
        hostileBadge: null, etaBar: null
    }
};

// ============================================================
// STORAGE — wrapper localStorage z JSON parse/stringify
// ============================================================
// ============================================================
// LZ — [v54.849] bezstratna kompresja LZW na bajtach UTF-8: kody 9–16 bitów (CLEAR przy pełnym słowniku 65536) upakowane
//   po 15 bitów w znaku UTF-16 (wartość + 32 → zakres 32..32799: bez znaków sterujących i bez surogatów, więc bezpieczne
//   dla localStorage). Używane TYLKO przez App.Storage dla dużych kluczy (ogc_expe_history), z weryfikacją przed zapisem.
//   Szerokość kodu liczona symetrycznie po obu stronach: max(9, bitlen(największy możliwy kod)); dekoder jest o jeden wpis
//   „do tyłu", więc największy możliwy kod to dla niego nextCode, a dla kodera nextCode − 1 (plus przypadek KwKwK).
// ============================================================
