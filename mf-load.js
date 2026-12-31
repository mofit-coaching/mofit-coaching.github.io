/* ======================================================================
   MOFIT screen loader (build 20261224-split1)
   index.html used to load 164 script files on every open. Now it loads
   one boot bundle, and each screen's code arrives the first time that screen is opened.
   Nothing about a screen changes: the same files run, in the same order, just later.
   ====================================================================== */
(function(){
var V="20261231-bootslim4";
var M={"boot":["mf-v11.js","pfx.js","salesbot.js","core.js","data.js","media.js","pro.js","offline.js","pose-results.js","mistakes.js","supps.js","prices.js","views.js","foodquality.js","qrcode.js","chat.js","ai.js","readiness.js","sources.js","connection.js","bodyblueprint.js","fx-avatars.js","barcode.js","plyrwrap.js","brand.js","ptr.js","skeleton.js","nutrition-pack.js","client-pack.js","ironink.js","vital.js","mf-glass.js"],"common":["alive.js","selfheal.js","search.js","voice.js","install.js","reactive-hero.js","cine.js","logolife.js","pfx-inner.js","scrollfx.js","splash.js","digits.js","motion.js","design.js","icons.js","data-systems2.js","data-systems3.js","data-systems4.js","data-rehab2.js","lab.js","anatomy.js","health.js","stepsboard.js","push.js","confetti.js","celebrate.js","charts.js","exdb-data.js","exdb.js","receipts-data.js","receipts.js","sharecard.js","rtl.js","mealsx.js","carbcycle.js","calcx.js","twin.js","bodyscan.js","smartswap.js","subs.js","attract.js","musclemap.js","askstudy.js","painguard.js","screens.js","league.js","stepper.js","input-safety.js","dayjs.min.js","fx-tooltips.js","fx-rings.js","fx-spring.js","dayjs-relative.js","dayjs-ar.js","egyscan.js","foodcatalog.js","swiper.js","exdrag.js","tour.js","rolling.js","sounds.js","crop.js","instant.js","momethod.js","vcall.js","logo.js","sublock.js","subdates.js","levelloading.js","story.js","chatpop.js","navfix.js","dashfix.js","navreveal.js","training.js","cardio.js","referral.js","simple.js","startdate.js","typo.js","typo2.js","diet-pdf.js"],"coach":["lvl11.js","pose-annotate.js","refLib.js","coach.js","loadaudit.js","coachbrain.js","cockpit.js","signup.js","annotate.js","inbox.js","showcase.js","screens.js","coachshell.js","ba-slider.js","ccalendar.js","ctable.js","configurator.js","anatomytable.js","desk.js","desk-rules.js","intake-desk.js","followup-desk.js","export-pdf.js","progbuilder.js","transform.js","coach-results.js","invite.js","xlsx-export.js"],"home":["home-calm.js","flame.js","firstweek.js","dates.js","ba-slider.js","forecast.js","matchday.js"],"train":["anims.js","warmup2.js"],"food":["minerals.js","foodbudget.js"],"habits":["ghealth.js"],"body":["posing.js","gallery.js","photos.js"],"form":["formlab.js"],"ai":["aichat.js"],"supps":[],"motion":["motionlab.js"]};
var D={"common":["boot"],"home":["common"],"train":["common"],"food":["common"],"habits":["common"],"body":["common"],"form":["common"],"ai":["common"],"supps":["common"],"motion":["common"],"coach":["boot"]};
var TAB={"home":"home","train":"train","food":"food","habits":"habits","body":"body","form":"form","ai":"ai","supps":"supps","motion":"motion","clients":"coach","setup":"coach","refs":"coach","videos":"coach","foods":"coach"};
var SYM={"MOFIT_BUILD":"common","stamp":"common","aichCall":"ai","aichConfigured":"ai","aichBubble":"ai","aichAppend":"ai","aichAsk":"ai","aichHand":"ai","aichFit":"ai","__aichFit":"ai","viewAiChat":"ai","ready":"common","sm":"common","anatomySVG":"common","anatomyScan":"common","__mofitAnatomyTable":"coach","setsFor":"coach","mofitAnatomyTableHTML":"coach","ensureLottie":"train","empty":"train","mofitLottie":"train","ensureLib":"coach","openAnnotator":"coach","anOpen":"coach","__mofitAskStudy":"common","cardHTML":"common","wire":"common","askStudyMount":"common","calcCards":"common","out":"common","kcal":"common","prot":"common","rm":"common","exercisesFor":"common","mapBody":"common","paintMap":"common","countUp":"common","armCounters":"common","bind":"common","mofitAttract":"common","markup":"common","toggle":"common","finish":"common","bodyScanHTML":"common","bsMount":"common","bsFocus":"common","bsReset":"common","__mofitCalcX":"common","compute":"common","fromProfile":"common","measuredTDEE":"common","openCalc":"common","enhance":"common","__mofitCalcHooked":"common","hook":"common","__mofitCarbCycle":"common","cycleOf":"common","tierGrams":"common","bandFor":"common","apply":"common","mfCycleApply":"common","mfCycleInfo":"common","base":"common","suggestWeek":"common","planTarget":"common","sumHTML":"common","weekAvg":"common","__mfCcHooked":"common","hookCoach":"common","decorate":"common","__mfCcViews":"common","hookViews":"common","hrMax":"common","zoneBand":"common","zoneBpm":"common","loadIntake":"common","flagsOf":"common","suggest":"common","protocolsOf":"common","savePlan":"common","coachHTML":"common","readInputs":"common","renderOut":"common","renderFlags":"common","listHTML":"common","marksHTML":"common","carbBand":"common","kcalEstimate":"common","carbOut":"common","carbHTML":"common","renderCarb":"common","wireCoach":"common","wireList":"common","wireCarb":"common","loadMarks":"common","clientRowHTML":"common","clientCardHTML":"common","wireClient":"common","markDone":"common","mofitCardio":"common","cardioEditorHTML":"common","wireCardioEditor":"common","gridRange":"coach","shiftYm":"coach","buildEvents":"coach","fetchCheckins":"coach","viewCal":"coach","win":"common","mini":"common","mofitCelebrate":"common","M":"common","w":"common","N":"common","go":"common","__mofitChartLib":"common","mofitCharts":"common","__chatpop":"common","ensure":"common","restore":"common","minimize":"common","__chatpopMinimize":"common","__chatpopRestore":"common","aim":"common","chk":"common","__mfResults":"coach","shrink":"coach","uploadPhoto":"coach","pubUrl":"coach","drawList":"coach","mofitResultsCard":"coach","mofitLoadResults":"coach","mofitResultUrl":"coach","loadClients":"coach","profileFields":"coach","readProfile":"coach","weeklyReportBody":"coach","weeklyReportCard":"coach","progressAnalysis":"coach","progressCard":"coach","viewClients":"coach","addClientSheet":"coach","viewSetup":"coach","setupData":"coach","exdbNames":"coach","exdbCue":"coach","expickCSS":"coach","openExercisePicker":"coach","openProgramNameSheet":"coach","setupProgram":"coach","WEEKDAYS":"coach","weekEditor":"coach","macroDay":"coach","macroDraftGet":"coach","macroHint":"coach","macroCardHTML":"coach","syncMacroCard":"coach","wireMacroCard":"coach","setupDiet":"coach","setupAccount":"coach","COACH_PHOTO_PATH":"coach","coachPhotoUrl":"coach","coachPhotoCard":"coach","viewVideos":"coach","viewFoods":"coach","fillCoachNote":"coach","deleteClientFlow":"coach","ciTone":"coach","checkinOverviewCard":"coach","seenSpan":"coach","seenHTML":"coach","renderStaffCard":"coach","addAssistantSheet":"coach","viewAssign":"coach","macroCardSync":"coach","refreshSeen":"coach","assign":"coach","unassign":"coach","pickAssistant":"coach","brainKey":"coach","brainDismissMap":"coach","brainDismissedSet":"coach","brainDismiss":"coach","coachBrainSuggestions":"coach","brainFoodKey":"coach","brainDaysBack":"coach","brainMedian":"coach","brainRoundQty":"coach","brainQty":"coach","coachBrainFoodSuggestions":"coach","viewBrain":"coach","coachBrainCard":"coach","movePill":"coach","navFollow":"coach","ckpRows":"coach","ckpAction":"coach","ckpRow":"coach","viewCockpit":"coach","noop":"common","promise":"common","execute":"common","workerDone":"common","convert":"common","isOk":"common","prop":"common","onlyPositiveInt":"common","randomInt":"common","toDecimal":"common","colorsToRgb":"common","hexToRgb":"common","getOrigin":"common","setCanvasWindowSize":"common","setCanvasRectSize":"common","getCanvas":"common","ellipse":"common","randomPhysics":"common","updateFetti":"common","onDone":"common","update":"common","fireLocal":"common","onResize":"common","done":"common","fire":"common","confettiCannon":"common","getDefaultFire":"common","transformPath2D":"common","shapeFromPath":"common","shapeFromText":"common","confetti":"common","__mofitConfigurator":"coach","pick":"coach","loadImg":"common","layout":"common","clamp":"common","rows":"coach","setStat":"common","fix":"common","dashFixStats":"common","dTime":"home","dDay":"home","dRel":"home","wm":"common","upgrade":"common","mofitWordmark":"common","fixRun":"common","proc":"common","walk":"common","cue":"common","cues":"common","flush":"common","bmr":"coach","kcalTarget":"coach","proteinTarget":"coach","risk":"coach","strengths":"coach","program":"coach","scout":"coach","opinions":"coach","board":"coach","defaultRules":"coach","evalRules":"coach","orders":"coach","NUTOOLS":"coach","DESK":"coach","triage":"coach","audit":"coach","printHtml":"common","__mfDigits":"common","loc":"common","__mofitEgyScan":"common","readPhoto":"common","camScreen":"common","pickScreen":"common","detailScreen":"common","egyScanOpen":"common","EXDB":"common","lookup":"common","mofitExdb":"common","tag":"common","persist":"common","rerender":"common","workoutPages":"coach","dietPages":"coach","loadLibs":"coach","waitForPdfFonts":"coach","pagesToPdf":"coach","idb":"coach","dirGet":"coach","dirSet":"coach","dirClear":"coach","pickFolder":"coach","save":"coach","loadLive":"coach","refreshCard":"coach","htmlCover":"coach","preview":"coach","mofitExport":"coach","fwFetch":"home","_fwWin":"home","firstWeekHTML":"home","firstWeekAfter":"home","_flameIgnite":"home","flameHeroHTML":"home","flameAfter":"home","flagPill":"coach","clientRow":"coach","detailHTML":"coach","FOLLOWUP_DESK":"coach","form":"common","FB_TIERS":"food","FB_ASOF":"food","FB_CATS":"food","FB_WT":"food","fbCat":"food","fbPer100":"food","fbTier":"food","fbPrice":"food","fbRow":"food","fbTotal":"food","fbMoney":"food","fbBadge":"food","__mofitCatalog":"common","openSheetSafe":"common","product":"common","browse":"common","openProductCatalog":"common","inject":"common","__mofitForecast":"home","days":"home","icon":"home","kind":"home","flModelFor":"form","flPt":"form","flMid":"form","flAngle":"form","flFrame":"form","flProxy":"form","flFrames":"form","flStat":"form","flRefTrunk":"form","flBarPath":"form","flRepFrames":"form","flCheck":"form","flChecksSquat":"form","flChecksDeadlift":"form","flChecksBench":"form","flChecksOhp":"form","flChecksHPress":"form","flChecksVPress":"form","flChecksRow":"form","flChecksPulldown":"form","flChecksHinge":"form","flChecksLunge":"form","flChecksCurl":"form","flChecksExtend":"form","flChecksRaise":"form","flChecksCalf":"form","flChecksLegMach":"form","flChecksGeneric":"form","flAngSample":"form","flAngFromSamples":"form","flAngleOfTrack":"form","flResolveAngle":"form","flChecksFB":"form","flRaiseSeries":"form","flRaiseReps":"form","flChecksRaiseFB":"form","flApplyAngle":"form","flAnalyze":"form","FormLab":"form","flCss":"form","flLoadScript":"form","flEnsureModel":"form","flDrawSkel":"form","flBarPathSVG":"form","flGhostBox":"form","flRepChart":"form","flResultSheet":"form","flLoadScans":"form","flLoadGhosts":"form","flSaveScan":"form","flSetGhost":"form","flBodyState":"form","flTrimFrames":"form","flFail":"form","flClearFail":"form","flPrecheck":"form","flScan":"form","flRefreshList":"form","flDetectImage":"form","flPostureFront":"form","flPostureSide":"form","flPostureResult":"form","flPostureHist":"form","flPostureSaveHist":"form","flViewPosture":"form","flViewExercise":"form","viewFormLab":"form","__fxRings":"common","spring":"common","__fxSpring":"common","down":"common","up":"common","pop":"common","mofitSpring":"common","__fxTip":"common","text":"common","find":"common","show":"common","hide":"common","strip":"common","openGallery":"body","fillPhotoArchive":"body","glOpen":"body","platform":"habits","token":"habits","loadGis":"habits","state":"habits","doConnect":"habits","doDisconnect":"habits","doResync":"habits","lastSyncLine":"habits","autoGuide":"habits","iosCard":"habits","renderStepsSlot":"habits","renderHomeCard":"habits","ghRenderStepsSlot":"habits","ghRenderHomeCard":"habits","HS_TYPES":"common","healthCardHTML":"common","wireHealth":"common","coachHealthHTML":"common","drawHealth":"common","__homeCalm":"home","filled":"home","refreshDrawer":"home","makeDrawer":"home","_A":"common","ICO":"common","EMOJI_ICO":"common","ICO_GRP":"common","CANVAS_GLYPH":"common","CANVAS_BADGE":"common","mofitCanvasGlyph":"common","ico":"common","_EMO_RE":"common","_SKIP":"common","iconize":"common","_tabsBase":"coach","_viewHomeBase":"coach","inboxItems":"coach","inboxRow":"coach","bcastList":"coach","bcastSend":"coach","bcastCard":"coach","viewInbox":"coach","viewHub":"coach","cleanText":"common","cleanRow":"common","mofitClean":"common","__mofitPwa":"common","navGap":"common","shadowRoots":"common","styleTree":"common","dismiss":"common","loggedIn":"common","afterLogin":"common","tune":"common","rel":"coach","profileFor":"coach","navCount":"coach","summary":"coach","rowHTML":"coach","copyText":"coach","openOne":"coach","INTAKE_DESK":"coach","invUrl":"coach","drawInvQR":"coach","renderInvite":"coach","OHSA":"common","CES_PHASES":"common","correctiveRoutine":"common","assessmentCardHTML":"common","wireAssessment":"common","bodyComp":"common","bodyCompCard":"common","wOk":"common","wksAr":"common","rateVerdict":"common","goalCardHTML":"common","rateAlert":"common","ZONES":"common","hrCardHTML":"common","wireHr":"common","LIFTS":"common","LVL":"common","strengthCardHTML":"common","TIPS":"common","tipCardHTML":"common","todayCardHTML":"common","wireToday":"common","ONB":"common","maybeOnboard":"common","_bip":"common","isStandalone":"common","installCardHTML":"common","wireInstall":"common","MUSCLE_COLOR":"common","mColor":"common","ARM":"common","FOREARM":"common","DELT":"common","BODY_FRONT":"common","BODY_BACK":"common","muscleVol":"common","muscleLegend":"common","muscleMapSVG":"common","mChip":"common","WU":"common","LOWER":"common","warmupPlan":"common","warmupCardHTML":"common","wireWarmup":"common","feederHTML":"common","medalSVG":"common","crownSVG":"common","trophySVG":"common","rewardText":"common","countdown":"common","escAr":"common","podHTML":"common","trophyHTML":"common","lastPodiumHTML":"common","prizeLineHTML":"common","headHTML":"common","explainHTML":"common","inviteHTML":"common","teaserHTML":"common","tabHTML":"common","cfgHTML":"common","startModalHTML":"common","maybeShowStartModal":"common","wireCfg":"common","wireStart":"common","wireRespond":"common","wireGrant":"common","wireEnd":"common","fetchBoard":"common","joinedNow":"common","viewLeague":"common","leagueHTML":"common","leagueAfter":"common","leagueStartModal":"common","__mofitLevelLoading":"common","bar":"common","toastAchievement":"common","mofitLevelLoading":"common","mofitAchievement":"common","__mofitLoadAudit":"coach","bandOf":"coach","patternOf":"coach","muscleOfName":"coach","pLabel":"coach","nf":"coach","setCount":"coach","plannedFor":"coach","viewLoadAudit":"coach","deloadState":"coach","sourcesSheet":"coach","mofitLoadAudit":"coach","__mofitLogo":"common","play":"common","mofitLogo":"common","sc":"common","st":"common","logo":"coach","isPhone":"coach","buttons":"coach","tabOf":"coach","paintIcons":"coach","centerPx":"coach","activeIndex":"coach","ease":"coach","step":"coach","slide":"coach","onNavClick":"coach","__mofitMatchday":"home","mofitMatchdayHTML":"home","addButton":"home","__mofitMealsX":"common","dayRows":"common","insertRows":"common","sheetSave":"common","sheetUse":"common","sheetCopyDay":"common","paintCard":"common","roll":"common","volWeek":"common","MIN_KEYS":"food","MIN_WHY":"food","hasMinCols":"food","hasMinData":"food","mineralCalc":"food","mineralTargets":"food","_minFmt":"food","mineralLine":"food","sumMinerals":"food","mineralTotHTML":"food","moConsistency":"common","moProgression":"common","moForm":"common","moTier":"common","moBar":"common","moCardHTML":"common","moMount":"common","moAfterRender":"common","__mfMotion":"common","scrollTo":"common","enter":"common","__mofitMuscleMap":"common","muscleMapMount":"common","__mofitPainGuard":"common","ecgPath":"common","home":"common","train":"common","food":"common","bub":"common","chat":"common","habits":"common","supps":"common","coach":"common","PFXI":"common","resizeBlob":"body","signedUrl":"body","ppLoadCloud":"body","ppAddCloud":"body","ppStarCloud":"body","ppDelCloud":"body","ppCheckinUnarchived":"body","ppPullCheckin":"body","bindCmp":"body","AN_COLORS":"coach","AN_SPEEDS":"coach","AN_FRAME":"coach","AN":"coach","anFmt":"coach","anId":"coach","anEsc":"coach","anInjectStyles":"coach","anShell":"coach","anClose":"coach","anExportPanel":"coach","anExportAsk":"coach","anExportRun":"coach","anExportDone":"coach","anWireVideo":"coach","anStroke":"coach","ANS_BONES":"coach","ANS_MARKABLE":"coach","ANS_LM":"coach","ANB_SEG":"coach","ANB_ANG":"coach","anbPts":"coach","anbAnalyze":"coach","anbAngles":"coach","ANB_SIDE":"coach","anbSpeeds":"coach","anbSeries":"coach","anbSpeedColor":"coach","anbOverlay":"coach","anSkeleton":"coach","anContainDraw":"coach","anPhotoStrokes":"coach","anTrackFrameAt":"coach","anChartDraw":"coach","anShowChart":"coach","anMistakeShow":"coach","anChartTick":"coach","anLoadScript":"coach","anAutoScriptP":"coach","anAutoScript":"coach","anPhotoCache":"coach","anPhotoImg":"coach","anJointNote":"coach","AN_TOOLS":"coach","anDrawTools":"coach","anCur":"coach","anNewMoment":"coach","anDrawMoms":"coach","anDrawNote":"coach","anFreshCheck":"coach","openAnnotateStudio":"coach","openAnnotateViewer":"coach","CMP_ANG":"coach","cmpAngle":"coach","AN_CMPJ":"coach","anSeriesV1":"coach","cmpModel":"coach","cmpEnsure":"coach","cmpCss":"coach","cmpSlug":"coach","openCompare":"coach","__anMatchPhase":"coach","__anDebug":"coach","POSE_MAX":"body","PW_FIELDS":"body","PW_DAYS":"body","poseUrls":"body","poseUrl":"body","isCoachMe":"body","viewPosing":"body","poseCard":"body","viewPeak":"body","dayView":"body","PB_GOALCAT":"coach","PB_INJURIES":"coach","pbRecommend":"coach","pbInjuryPass":"coach","openProgramBuilder":"coach","pbDraft":"coach","askState":"common","b64ToU8":"common","syncSubscription":"common","enable":"common","removeCard":"common","showCard":"common","scheduleAsk":"common","pushTest":"common","RECEIPTS":"common","mofitReceipts":"common","REF_JOINTS":"coach","refModelReady":"coach","refEnsure":"coach","refImgReady":"coach","refEnsureImg":"coach","refAngle":"coach","refVis":"coach","refAnalyse":"coach","refCss":"coach","refEsc":"coach","refRights":"coach","refList":"coach","refStorageBytes":"coach","REF_MB":"coach","refPoster":"coach","refSigned":"coach","REF_J":"coach","refDeg":"coach","viewRefs":"coach","REF_ICON_SVG":"coach","__refDbg":"coach","refUrl":"common","drawRefQR":"common","agoAr":"common","renderReferral":"common","normDigits":"common","emptyStateHTML":"coach","baPair":"coach","__mfScrollFx":"common","lv":"common","onLogin":"common","libs":"common","__mofitSearch":"common","mofitNorm":"common","_scSetup":"common","_scFrame":"common","drawShareCard":"common","_scRecord":"common","_scExt":"common","shareProgressCard":"common","shareStreakCard":"common","SHOWCASE":"coach","results":"coach","quotes":"coach","steps":"coach","league":"coach","invite":"coach","coachFig":"coach","tagline":"coach","faq":"coach","bindBA":"coach","consult":"coach","bindConsult":"coach","sellCSS":"coach","heroBlock":"coach","whoFor":"coach","whatYouGet":"coach","priceBlock":"coach","fillPrices":"coach","bigCTA":"coach","resultsSlot":"coach","fillResults":"coach","drawShowcase":"coach","coachPhotoProbe":"coach","SU_DAYS":"coach","drawSignup":"coach","submitSignup":"coach","_viewClientsBase":"coach","renderPending":"coach","__mfSimple":"common","injectCSS":"common","mode":"common","simpleOn":"common","heroFor":"common","mfSimpleRefresh":"common","ac":"common","tone":"common","mofitSound":"common","__mfsLive":"common","appShown":"common","off":"common","__mfStartDate":"common","daysTo":"common","who":"common","mfPlanStart":"common","mfPlanFuture":"common","coachChip":"common","mfStartDateSheet":"common","mfStartRefresh":"common","__stp":"common","hold":"common","commit":"common","wrapSet":"common","pctOf":"common","coachCard":"common","clientCard":"common","stepsCoachCard":"common","stepsClientCard":"common","sync":"common","isoLocal":"common","addMonthsClamped":"common","monthLabel":"common","mfDateField":"common","mfOpenDatePicker":"common","mfWireDateField":"common","monthsFromUI":"common","bonusOf":"common","__mfSubDates":"common","mfWireSubDates":"common","mfSubRecalcEnd":"common","spGuessTier":"common","spGuessMonths":"common","spPriceFor":"common","subPickerHTML":"common","wireSubPicker":"common","subExpiredClient":"common","slFmtDate":"common","renderSubLock":"common","sbRow":"common","sbRowHTML":"common","viewSubs":"common","__mofitSwiper":"common","lib":"common","upgradeQuotes":"common","upgradeDays":"common","upgradeRail":"common","sweep":"common","loadDriver":"common","mofitTour":"common","CARDIO_TYPES":"common","CARDIO_INT":"common","cardioInt":"common","weekRange":"common","cardioCardHTML":"common","wireCardioCard":"common","openExHistory":"common","RPE_TXT":"common","wStartKey":"common","markWorkoutStart":"common","workoutStart":"common","finishCardHTML":"common","openFinish":"common","loadCardHTML":"common","blockReviewHTML":"common","wireBlockReview":"common","BADGES":"common","heatmapHTML":"common","streakCardHTML":"common","streakAfter":"common","_hmSessions":"common","_streakNew":"common","_streakKey":"common","_streakCount":"common","tfUrl":"coach","tfStats":"coach","tfQR":"coach","drawTransformCard":"coach","shareTransformCard":"coach","renderTransformTeaser":"coach","latestRows":"common","avatarSVG":"common","deltaChips":"common","hydrate":"common","DigitalTwin":"common","MOFIT_TYPO":"common","vis":"common","clear":"common","all":"common","main":"common","hero":"common","gridBar":"common","ration":"common","sure":"common","MOFIT_TYPO2":"common","allRun":"common","MOFIT_TYPO2_TIMER":"common","room":"common","sendLink":"common","vcallSheet":"common","linkifyP":"common","__mofitVoice":"common","parseSet":"common","parseFood":"common","listen":"common","wireFood":"common","fillQty":"common","floatBtn":"common","mofitParseSet":"common","mofitParseFood":"common","derived":"train","stored":"train","planFor":"train","clientHTML":"train","saveDay":"train","clearDay":"train","coachInto":"train","mofitWarmup":"train","zip":"coach","workbook":"coach","exportXlsx":"coach","mofitExportXlsx":"coach"};
var state={};
function base(){ return "mf-b/"; }
/* A file that did not arrive is not a dead app. On a weak line one bundle drops while the rest
   load, and the old loader resolved it like a good one: the chain "finished", boot() ran with
   code missing, no view came up, and the boot watchdog in index.html decided the app was dead
   and reloaded it. Ask twice more before believing it; the failed element never ran, so asking
   again is safe. */
function inject(src,label,res){
  var tries=0;
  function go(){
    var s=document.createElement("script");
    s.src=src(); s.async=false;
    s.onload=function(){ res(); };
    s.onerror=function(){
      if(++tries<3){ setTimeout(go,700*tries); return; }
      if(window.__mfErr) window.__mfErr.push(label+" failed");
      res();
    };
    document.body.appendChild(s);
  }
  go();
}
function loadBundle(name){
  if(state[name]) return state[name];
  if(!M[name]) return Promise.resolve();
  var deps=(D[name]||[]).map(loadBundle);
  state[name]=Promise.all(deps).then(function(){
    return new Promise(function(res){
      inject(function(){ return base()+name+".js?v="+V; },"bundle "+name,res);
    });
  });
  return state[name];
}
window.MF={
  version:V,
  have:function(name){ return !M[name]||!!state[name]; },
  loaded:function(name){ return !!state[name]; },
  need:function(name){ return loadBundle(name); },
  screen:function(tab){ return TAB[tab]||null; },
  manifest:M,
  calls:function(){ return Object.keys(state).filter(function(k){ return state[k]; }); }
};
/* first screen: the role decides. A client opens home, a coach opens the client list. */
function first(){
  var role=null;
  try{ var me=JSON.parse(localStorage.getItem("mofit_me")||"null"); if(me&&me.role) role=me.role; }catch(e){}
  if(!role){ try{ var ref=null; for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(/^sb-.*-auth-token$/.test(k)){ var o=JSON.parse(localStorage.getItem(k)||"{}"); var u=o&&(o.user||(o.currentSession&&o.currentSession.user)); if(u){ ref=u; break; } } } if(ref) role=(ref.user_metadata&&ref.user_metadata.role)||"client"; }catch(e){} }
  return role==="coach"?"coach":"home";
}
/* the boot bundle is in the document already (it is the only static script); the first
   screen's bundle goes in next, then the app starts exactly as it did before. */
function start(){
  var f=first();
  /* A coach gets every bundle, in manifest order: the coach screens reach into client code
     (the calendar draws the client's body forecast, the desk counts client stats), and a coach
     on a desktop is not the slow path this change is for. A client gets its own screen only. */
  var seq=(f==="coach"?Object.keys(M):[f]);
  /* six files the manifest never got: they were script tags in index.html before the
     split and live in no bundle. wow-b.js carries the rule that hides the #iron landing
     whenever #loginView is hidden, so without it every signed-in user landed on the
     marketing hero. Same tags, same order, just loaded here. */
  var EXTRA=["popups.js","wow-b.js","wow-c.js","wow-d.js","wow-e.js","wow-f.js"];
  /* Dec 31, first-open speed: Anton, Outfit and Changa are used by the landing sections
     below the fold and by app headings, not by the screen that opens first. Their faces
     moved to fonts-late.css and arrive here, the moment the boot bundle is in, so they
     never take bandwidth from the first paint. Same declarations, same swap behaviour. */
  function lateFonts(){
    if(window.__mfLateFonts) return; window.__mfLateFonts=1;
    try{
      var l=document.createElement("link");
      l.rel="stylesheet"; l.href="fonts-late.css?v=fonts1";
      document.head.appendChild(l);
    }catch(e){}
  }
  function loadExtra(){
    return EXTRA.reduce(function(p,n){ return p.then(function(){
      return new Promise(function(res){
        inject(function(){ return n+"?v="+V; },"extra "+n,res);
      });
    }); },Promise.resolve());
  }
  /* Dec 29, first-open speed: the login form and its submit handler live in the boot
     bundle alone. Show the login the moment that bundle is in, instead of waiting for
     common.js, the screen bundle and the six extras (~3.7s more on a first open at
     1.6 Mbps). Everything after sign-in still waits for the whole chain: boot() races
     MF.chain, so a session that arrives early is held, not thrown at half an app. */
  var chain;
  if(f!=="coach"){
    chain=loadBundle("boot").then(lateFonts,lateFonts).then(function(){ revealLogin(); return Promise.all(seq.map(loadBundle)); });
  }else{
    chain=seq.reduce(function(p,n){ return p.then(function(){ return loadBundle(n); }); },Promise.resolve());
  }
  chain=chain.then(loadExtra);
  window.MF.chain=chain;
  chain.then(function(){
    /* the watchdog in index.html acts only once every file is in and the app still is not:
       that is a dead boot, not a slow one */
    window.__mfChainDone=1;
    try{ if(window.__mfBoot) window.__mfBoot(); else if(window.boot) boot(); }catch(e){ console.error(e); }
  });
}
/* A device with a session is already showing the app shell (html.mf-boot); the login is
   for everyone else, and it is fully wired by the boot bundle. */
function revealLogin(){
  try{
    if(document.documentElement.classList.contains("mf-boot")) return;
    var has=false;
    for(var i=0;i<localStorage.length;i++){ if(/^sb-.*-auth-token$/.test(localStorage.key(i)||"")){ has=true; break; } }
    if(has) return;
  }catch(e){}
  try{ if(typeof window.showLogin==="function"){ window.showLogin(); return; } }catch(e){}
  try{ var lv=document.getElementById("loginView"); if(lv) lv.classList.remove("hidden"); }catch(e){}
}
/* Any screen that reaches for code it does not have yet gets it, then redraws once.
   This is the net under the static map, not the plan: the map is what normally runs. */
var busy=false;
function missing(name){
  var b=SYM[name]; if(!b||!M[b]||state[b]||busy) return false;
  busy=true;
  loadBundle(b).then(function(){ busy=false; try{ if(window.render&&window.S&&window.S.me) render(); }catch(e){} });
  return true;
}
window.addEventListener("error",function(e){
  var m=String(e&&e.message||""); var hit=/^(\w+) is not defined/.exec(m)||/Cannot access '(\w+)' before initialization/.exec(m);
  if(hit) missing(hit[1]);
},true);
window.addEventListener("unhandledrejection",function(e){
  var m=String((e.reason&&e.reason.message)||e.reason||""); var hit=/^(\w+) is not defined/.exec(m);
  if(hit) missing(hit[1]);
});
/* the app catches a broken screen render with console.warn, so the error event never fires;
   watch that channel too and heal the same way: one load, one redraw. */
var warn0=console.warn;
console.warn=function(){
  try{
    var m=String(arguments[0]&&arguments[0].message||arguments[0]||"");
    var hit=/^(w+) is not defined/.exec(m);
    if(hit) missing(hit[1]);
  }catch(e){}
  return warn0.apply(console,arguments);
};
window.__mfErr=[];
/* Register the shell as early as this file runs (pro.js registers too; a second call for
   the same script and scope is a no-op). The sooner index.html and offline.html are cached,
   the sooner a dropped connection has a page to land on instead of Safari's own error. */
try{
  if("serviceWorker" in navigator && location.protocol==="https:") navigator.serviceWorker.register("sw.js").catch(function(){});
}catch(e){}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start,{once:true}); else start();
})();
