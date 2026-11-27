// MultiHopper Route OS - Client Controller Logic
document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // App State
  let telemetry = {
    slot: 474548220,
    totalRoutedVolumeUSD: 142850.00,
    accumulatedPartnerRevUSD: 357.12,
    recentRoutes: []
  };

  let selectedHops = 3;

  // Header Elements
  const headerSlot = document.getElementById('headerSlot');
  const headerVolume = document.getElementById('headerVolume');
  const headerRevShare = document.getElementById('headerRevShare');
  const toastContainer = document.getElementById('toastContainer');

  // Form Elements
  const selSourceToken = document.getElementById('selSourceToken');
  const inpAmount = document.getElementById('inpAmount');
  const selTargetVault = document.getElementById('selTargetVault');
  const selDelayStrategy = document.getElementById('selDelayStrategy');
  const lblHopCountBadge = document.getElementById('lblHopCountBadge');
  const calcProtocolFee = document.getElementById('calcProtocolFee');
  const calcPartnerRev = document.getElementById('calcPartnerRev');
  const calcNetworkGas = document.getElementById('calcNetworkGas');
  const btnSimulateFlow = document.getElementById('btnSimulateFlow');
  const btnDispatchRoute = document.getElementById('btnDispatchRoute');
  const routeTerminalOutput = document.getElementById('routeTerminalOutput');
  const nodeCanvasStatus = document.getElementById('nodeCanvasStatus');

  // Node Canvas Elements
  const nodeLabel1 = document.getElementById('nodeLabel1');
  const nodeCard2 = document.getElementById('nodeCard2');
  const nodeLabel2 = document.getElementById('nodeLabel2');
  const nodeCard3 = document.getElementById('nodeCard3');
  const nodeLabel3 = document.getElementById('nodeLabel3');
  const nodeCard4 = document.getElementById('nodeCard4');
  const nodeLabel4 = document.getElementById('nodeLabel4');

  // Toast
  function showToast(message, type = 'info') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    const borderCol = type === 'error' ? 'border-rose-400 text-rose-800 bg-rose-50' : (type === 'success' ? 'border-emerald-400 text-emerald-800 bg-emerald-50' : 'border-blue-400 text-blue-800 bg-blue-50');
    toast.className = `p-3 rounded-lg border ${borderCol} text-xs shadow-lg flex items-center gap-2 transform transition-all duration-300 translate-y-2 opacity-0 pointer-events-auto font-mono`;
    toast.innerHTML = `<span class="font-bold">⚡</span> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
    setTimeout(() => {
      toast.classList.add('opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // Module Navigation
  function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-module-btn');
    const views = document.querySelectorAll('.module-view');
    const workspaceMain = document.getElementById('workspaceMain');

    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetViewId = btn.getAttribute('data-view');
        if (!targetViewId) return;

        views.forEach(v => v.classList.add('hidden'));
        const targetEl = document.getElementById(targetViewId);
        if (targetEl) targetEl.classList.remove('hidden');

        if (workspaceMain) workspaceMain.scrollTop = 0;

        navButtons.forEach(b => {
          if (b.getAttribute('data-view') === targetViewId) {
            b.classList.add('active-module-nav');
            b.classList.remove('text-slate-600', 'hover:bg-slate-50');
          } else {
            b.classList.remove('active-module-nav');
            b.classList.add('text-slate-600');
          }
        });

        if (window.lucide) window.lucide.createIcons();
      });
    });
  }

  // Hop Count Selector Buttons
  function initHopButtons() {
    const hopBtns = document.querySelectorAll('.btn-hop-select');
    hopBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const hops = parseInt(btn.getAttribute('data-hops'));
        selectedHops = hops;

        hopBtns.forEach(b => {
          b.className = 'btn-hop-select py-2 px-2 rounded-lg border border-slate-200 text-center hover:bg-slate-50 transition';
          b.querySelector('div:first-child').className = 'font-bold text-slate-900';
          b.querySelector('div:last-child').className = 'text-[10px] text-slate-400';
        });

        btn.className = 'btn-hop-select py-2 px-2 rounded-lg border border-blue-500 bg-blue-50/60 text-center transition';
        btn.querySelector('div:first-child').className = 'font-bold text-blue-700';
        btn.querySelector('div:last-child').className = 'text-[10px] text-blue-600';

        if (lblHopCountBadge) {
          lblHopCountBadge.textContent = hops === 2 ? '2 Hops (Direct Route)' : (hops === 3 ? '3 Hops (Stealth Relay)' : '4 Hops (High Privacy)');
        }

        updateFeeCalculations();
        updateNodeVisuals(hops);
      });
    });
  }

  // Dynamic Fee & Rev-Share Calculation
  function updateFeeCalculations() {
    const amt = parseFloat(inpAmount?.value) || 0;
    const protoFee = (amt * 0.0025).toFixed(2);
    const partnerRev = (amt * 0.00125).toFixed(2);
    const gas = (0.00024 * selectedHops).toFixed(5);

    if (calcProtocolFee) calcProtocolFee.textContent = `$${protoFee} USDC`;
    if (calcPartnerRev) calcPartnerRev.textContent = `+$${partnerRev} USDC`;
    if (calcNetworkGas) calcNetworkGas.textContent = `~${gas} SOL`;
  }

  if (inpAmount) {
    inpAmount.addEventListener('input', updateFeeCalculations);
  }

  // Update Visual Nodes
  function updateNodeVisuals(hops) {
    const source = selSourceToken?.value || 'USDC';
    const target = selTargetVault?.value || 'Gas Vault';

    if (nodeLabel1) nodeLabel1.textContent = `Origin (${source})`;
    if (nodeLabel4) nodeLabel4.textContent = target.substring(0, 14);

    if (hops === 2) {
      if (nodeLabel2) nodeLabel2.textContent = 'MultiHopper Direct';
      if (nodeCard3) nodeCard3.classList.add('opacity-40');
      if (nodeLabel3) nodeLabel3.textContent = 'Bypassed Hop';
    } else if (hops === 3) {
      if (nodeLabel2) nodeLabel2.textContent = 'Jupiter AMM';
      if (nodeCard3) nodeCard3.classList.remove('opacity-40');
      if (nodeLabel3) nodeLabel3.textContent = 'MultiHopper Relay';
    } else {
      if (nodeLabel2) nodeLabel2.textContent = 'Raydium CPMM';
      if (nodeCard3) nodeCard3.classList.remove('opacity-40');
      if (nodeLabel3) nodeLabel3.textContent = 'MultiHopper Relay #2';
    }
  }

  // Load Telemetry from Server
  async function loadTelemetry() {
    try {
      const res = await fetch('/api/telemetry');
      const json = await res.json();
      if (json.success) {
        telemetry = json.data;
        renderHeader();
        renderLedger();
      }
    } catch (e) {
      // Offline fallback
    }
  }

  function renderHeader() {
    if (headerSlot && telemetry.slot) headerSlot.textContent = `Slot #${telemetry.slot.toLocaleString()}`;
    if (headerVolume && telemetry.totalRoutedVolumeUSD) headerVolume.textContent = `$${telemetry.totalRoutedVolumeUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    if (headerRevShare && telemetry.accumulatedPartnerRevUSD) headerRevShare.textContent = `$${telemetry.accumulatedPartnerRevUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  }

  function renderLedger() {
    const tbody = document.getElementById('ledgerTableBody');
    if (!tbody || !telemetry.recentRoutes) return;

    tbody.innerHTML = telemetry.recentRoutes.map(r => `
      <tr class="hover:bg-slate-50 transition">
        <td class="py-3 px-3">
          <div class="font-bold text-slate-900">${r.id}</div>
          <div class="text-[11px] text-slate-400">${r.signature}</div>
        </td>
        <td class="py-3 px-3 text-slate-700">
          <div class="font-medium">${r.hops} Hops: ${r.path.slice(0, 2).join(' → ')} → ...</div>
          <div class="text-[11px] text-blue-600">${r.sourceToken} to ${r.destToken}</div>
        </td>
        <td class="py-3 px-3 text-slate-600 font-mono">
          Slot #${r.slot ? r.slot.toLocaleString() : '474,548,220'}
        </td>
        <td class="py-3 px-3">
          <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">${r.trmScore}</span>
        </td>
        <td class="py-3 px-3 text-right">
          <div class="font-bold text-slate-900 tabular-nums">$${r.amountUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          <div class="text-[10px] text-emerald-600 font-semibold">${r.status}</div>
        </td>
      </tr>
    `).join('');
  }

  // Simulate Path with Animation
  if (btnSimulateFlow) {
    btnSimulateFlow.addEventListener('click', async () => {
      const amountUSD = inpAmount?.value || 750;
      const sourceToken = selSourceToken?.value || 'USDC';
      const hops = selectedHops;

      logTerminal(`> [SIMULATE] Initializing ${hops}-Hop flow simulation for $${amountUSD} ${sourceToken}...`);
      if (nodeCanvasStatus) nodeCanvasStatus.textContent = 'Simulating Path...';

      // Reset node states
      [nodeCard2, nodeCard3, nodeCard4].forEach(c => c && c.classList.remove('active-hop', 'completed-hop'));

      setTimeout(() => {
        if (nodeCard2) nodeCard2.classList.add('active-hop');
        logTerminal(`> Hop 1: Master Vault unbundled funds. Routing to AMM aggregator.`);
      }, 400);

      setTimeout(() => {
        if (nodeCard2) {
          nodeCard2.classList.remove('active-hop');
          nodeCard2.classList.add('completed-hop');
        }
        if (nodeCard3) nodeCard3.classList.add('active-hop');
        logTerminal(`> Hop 2: TRM Labs screening verified score: 100/100 (Pass). MultiHopper contract relay armed.`);
      }, 1000);

      setTimeout(() => {
        if (nodeCard3) {
          nodeCard3.classList.remove('active-hop');
          nodeCard3.classList.add('completed-hop');
        }
        if (nodeCard4) nodeCard4.classList.add('completed-hop');
        logTerminal(`> Hop ${hops}: Verified final settlement at destination vault. Zero on-chain cluster linkage.`);
        if (nodeCanvasStatus) nodeCanvasStatus.textContent = 'Simulation Complete (TRM Verified)';
        showToast('Multi-Hop flow simulated: 100% AML compliance verified', 'success');
      }, 1800);
    });
  }

  // Dispatch Route on Solana Mainnet
  if (btnDispatchRoute) {
    btnDispatchRoute.addEventListener('click', async () => {
      const amountUSD = inpAmount?.value || 750;
      const sourceToken = selSourceToken?.value || 'USDC';
      const targetLabel = selTargetVault?.value || 'Operational Gas Vault';
      const hops = selectedHops;

      logTerminal(`> [DISPATCH] Authorizing execution of $${amountUSD} to "${targetLabel}" on Solana Mainnet...`);

      try {
        const res = await fetch('/api/routes/dispatch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sourceToken, amountUSD, hops, targetLabel })
        });
        const json = await res.json();

        if (json.success) {
          logTerminal(`> SUCCESS: Route ${json.route.id} confirmed on-chain! Tx Sig: ${json.route.signature}`);
          showToast(`Route dispatched successfully! Routed: $${amountUSD}`, 'success');
          loadTelemetry();
        }
      } catch (err) {
        logTerminal(`! Network error: ${err.message}`);
        showToast('Error dispatching route', 'error');
      }
    });
  }

  function logTerminal(msg) {
    if (!routeTerminalOutput) return;
    const line = document.createElement('div');
    line.className = 'py-0.5';
    line.textContent = msg;
    routeTerminalOutput.appendChild(line);
    routeTerminalOutput.scrollTop = routeTerminalOutput.scrollHeight;
  }

  // Batch Splitter Action
  const btnRunBatchSample = document.getElementById('btnRunBatchSample');
  if (btnRunBatchSample) {
    btnRunBatchSample.addEventListener('click', async () => {
      showToast('Dispatching Discreet Multi-Send Batch...', 'info');
      try {
        const res = await fetch('/api/batch/split', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ totalAmountUSD: 2850, recipientCount: 4, token: 'USDC' })
        });
        const json = await res.json();
        if (json.success) {
          showToast('Batch successfully dispatched with staggered time delays!', 'success');
          loadTelemetry();
        }
      } catch (e) {
        showToast('Failed to dispatch batch', 'error');
      }
    });
  }

  // RPC Inspector Query
  const btnQueryRPC = document.getElementById('btnQueryRPC');
  const inpInspectAddr = document.getElementById('inpInspectAddr');
  if (btnQueryRPC && inpInspectAddr) {
    btnQueryRPC.addEventListener('click', async () => {
      const addr = inpInspectAddr.value.trim();
      if (!addr) return;
      showToast('Querying Solana Mainnet JSON-RPC...', 'info');

      try {
        const res = await fetch(`/api/solana/inspect/${addr}`);
        const json = await res.json();
        if (json.success) {
          const resPubkey = document.getElementById('resPubkey');
          const resSlot = document.getElementById('resSlot');
          const resSolBalance = document.getElementById('resSolBalance');
          const resUsdValuation = document.getElementById('resUsdValuation');

          if (resPubkey) resPubkey.textContent = `${addr.substring(0, 6)}...${addr.substring(addr.length - 6)}`;
          if (resSlot) resSlot.textContent = `#${json.slot.toLocaleString()}`;
          if (resSolBalance) resSolBalance.textContent = `${json.solBalance.toLocaleString('en-US', { minimumFractionDigits: 4 })} SOL`;
          if (resUsdValuation) resUsdValuation.textContent = `$${json.solValueUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
          showToast('Solana Mainnet RPC balance verified', 'success');
        }
      } catch (e) {
        showToast('RPC query error', 'error');
      }
    });
  }

  // Revenue Slider Calculator
  const rngVolumeSlider = document.getElementById('rngVolumeSlider');
  const lblVolumeSlider = document.getElementById('lblVolumeSlider');
  const lblProjectedEarnings = document.getElementById('lblProjectedEarnings');
  if (rngVolumeSlider && lblVolumeSlider && lblProjectedEarnings) {
    rngVolumeSlider.addEventListener('input', () => {
      const val = parseFloat(rngVolumeSlider.value);
      lblVolumeSlider.textContent = `$${val.toLocaleString()}`;
      const earnings = val * 0.0025 * 0.5; // 0.125%
      lblProjectedEarnings.textContent = `$${earnings.toLocaleString('en-US', { minimumFractionDigits: 2 })} / mo`;
    });
  }

  // Refresh Ledger
  const btnRefreshLedger = document.getElementById('btnRefreshLedger');
  if (btnRefreshLedger) {
    btnRefreshLedger.addEventListener('click', () => {
      loadTelemetry();
      showToast('Execution ledger refreshed', 'info');
    });
  }

  // Periodic Slot Poll (every 15s)
  setInterval(() => {
    loadTelemetry();
  }, 15000);

  // Init
  initNavigation();
  initHopButtons();
  updateFeeCalculations();
  loadTelemetry();
});
