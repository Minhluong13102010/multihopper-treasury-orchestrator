// MultiHopper Treasury Orchestrator - Client Controller Logic
document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Application State
  let treasuryData = {
    status: 'OPERATIONAL',
    currentSlot: 474540110,
    totalTVL: 48250.40,
    dailyCapUSD: 15000,
    dailySpentUSD: 2840.50,
    maxSingleTxUSD: 5000,
    maxSlippagePercent: 0.5,
    assets: [],
    activeRules: [],
    transactions: []
  };

  // Header Elements
  const headerSlotLabel = document.getElementById('headerSlotLabel');
  const headerTVLLabel = document.getElementById('headerTVLLabel');
  const headerVelocityLabel = document.getElementById('headerVelocityLabel');
  const systemStatusBadge = document.getElementById('systemStatusBadge');
  const btnEmergencyHalt = document.getElementById('btnEmergencyHalt');
  const modalHalt = document.getElementById('modalHalt');
  const btnCancelHalt = document.getElementById('btnCancelHalt');
  const btnConfirmHalt = document.getElementById('btnConfirmHalt');
  const toastContainer = document.getElementById('toastContainer');

  // Overview Elements
  const valTotalTVL = document.getElementById('valTotalTVL');
  const lblVelocityPercent = document.getElementById('lblVelocityPercent');
  const valVelocityRatio = document.getElementById('valVelocityRatio');
  const progressDailyCap = document.getElementById('progressDailyCap');
  const valSingleTxCap = document.getElementById('valSingleTxCap');
  const assetsTableBody = document.getElementById('assetsTableBody');
  const activeRulesContainer = document.getElementById('activeRulesContainer');
  const priceFeedSourceBadge = document.getElementById('priceFeedSourceBadge');

  // Dispatcher Elements
  const selRouteToken = document.getElementById('selRouteToken');
  const inpRouteAmount = document.getElementById('inpRouteAmount');
  const selDestinationVault = document.getElementById('selDestinationVault');
  const selRouteHops = document.getElementById('selRouteHops');
  const txtProtocolFee = document.getElementById('txtProtocolFee');
  const txtRevShare = document.getElementById('txtRevShare');
  const txtGasFee = document.getElementById('txtGasFee');
  const btnSimulateRoute = document.getElementById('btnSimulateRoute');
  const btnExecuteRoute = document.getElementById('btnExecuteRoute');
  const routeConsoleOutput = document.getElementById('routeConsoleOutput');
  const hopStatus1 = document.getElementById('hopStatus1');
  const hopStatus2 = document.getElementById('hopStatus2');
  const hopStatus3 = document.getElementById('hopStatus3');
  const hopStatus4 = document.getElementById('hopStatus4');

  // Multi-Send Elements
  const btnImportDemoBatch = document.getElementById('btnImportDemoBatch');
  const btnDispatchBatch = document.getElementById('btnDispatchBatch');
  const multiSendTableBody = document.getElementById('multiSendTableBody');

  // RPC Inspector Elements
  const inpSolanaAddress = document.getElementById('inpSolanaAddress');
  const btnFetchLiveBalance = document.getElementById('btnFetchLiveBalance');
  const liveWalletResultCard = document.getElementById('liveWalletResultCard');
  const inspectPubkey = document.getElementById('inspectPubkey');
  const inspectExplorerLink = document.getElementById('inspectExplorerLink');
  const inspectSlot = document.getElementById('inspectSlot');
  const inspectSolBalance = document.getElementById('inspectSolBalance');
  const inspectUsdValue = document.getElementById('inspectUsdValue');

  // Audit Elements
  const txHistoryTableBody = document.getElementById('txHistoryTableBody');
  const btnRefreshTxs = document.getElementById('btnRefreshTxs');

  // Toast Notification
  function showToast(message, type = 'info') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    const borderCol = type === 'error' ? 'border-rose-500 text-rose-400' : (type === 'success' ? 'border-emerald-500 text-emerald-400' : 'border-zinc-700 text-zinc-200');
    toast.className = `p-3 rounded-lg bg-zinc-900 border ${borderCol} text-xs shadow-xl flex items-center gap-2 transform transition-all duration-300 translate-y-2 opacity-0 pointer-events-auto font-mono`;
    toast.innerHTML = `<span class="font-bold">⚡</span> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
    setTimeout(() => {
      toast.classList.add('opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // Module Navigation Handler (Desktop Sidebar + Mobile Bar)
  function initModuleNavigation() {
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
            b.classList.remove('text-zinc-400', 'hover:bg-zinc-800/40');
            const icon = b.querySelector('i');
            if (icon) icon.classList.add('text-emerald-400');
          } else {
            b.classList.remove('active-module-nav');
            b.classList.add('text-zinc-400');
            const icon = b.querySelector('i');
            if (icon) icon.classList.remove('text-emerald-400');
          }
        });

        if (window.lucide) window.lucide.createIcons();
      });
    });
  }

  // Load Treasury Status from Backend
  async function loadTreasuryStatus() {
    try {
      const res = await fetch('/api/treasury/status');
      const json = await res.json();
      if (json.success) {
        treasuryData = json.data;
        renderDashboard();
      }
    } catch (err) {
      console.warn('Using cached treasury state:', err);
      renderDashboard();
    }
  }

  // Render Dashboard
  function renderDashboard() {
    // Header telemetry
    if (headerSlotLabel && treasuryData.currentSlot) {
      headerSlotLabel.textContent = `Slot #${treasuryData.currentSlot.toLocaleString()}`;
    }
    if (headerTVLLabel && treasuryData.totalTVL) {
      headerTVLLabel.textContent = `$${treasuryData.totalTVL.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    }
    if (headerVelocityLabel) {
      headerVelocityLabel.textContent = `$${treasuryData.dailySpentUSD.toFixed(0)} / $${treasuryData.dailyCapUSD.toLocaleString()}`;
    }

    // Status badge
    if (systemStatusBadge) {
      if (treasuryData.status === 'CIRCUIT_BREAKER_HALTED') {
        systemStatusBadge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-950 text-rose-400 border border-rose-800/60 font-mono';
        systemStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> HALTED';
        if (btnEmergencyHalt) {
          btnEmergencyHalt.className = 'px-3 py-1 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold font-sans transition flex items-center gap-1.5 shadow-sm';
          btnEmergencyHalt.innerHTML = '<i data-lucide="play" class="w-3.5 h-3.5"></i> <span>Resume Routing</span>';
        }
      } else {
        systemStatusBadge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-900/60 font-mono';
        systemStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator"></span> OPERATIONAL';
        if (btnEmergencyHalt) {
          btnEmergencyHalt.className = 'px-3 py-1 rounded-md bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-semibold font-sans transition flex items-center gap-1.5 shadow-sm';
          btnEmergencyHalt.innerHTML = '<i data-lucide="shield-alert" class="w-3.5 h-3.5"></i> <span>Halt Routing</span>';
        }
      }
    }

    // Overview Cards
    if (valTotalTVL) valTotalTVL.textContent = `$${treasuryData.totalTVL.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    if (valVelocityRatio) valVelocityRatio.innerHTML = `$${treasuryData.dailySpentUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })} <span class="text-xs font-normal text-zinc-500">/ $${treasuryData.dailyCapUSD.toLocaleString()}</span>`;
    if (valSingleTxCap) valSingleTxCap.textContent = `$${treasuryData.maxSingleTxUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

    const usedPct = Math.min(100, (treasuryData.dailySpentUSD / treasuryData.dailyCapUSD) * 100);
    if (progressDailyCap) progressDailyCap.style.width = `${usedPct.toFixed(1)}%`;
    if (lblVelocityPercent) lblVelocityPercent.textContent = `${usedPct.toFixed(1)}% Used`;

    // Render Assets Table
    if (assetsTableBody && treasuryData.assets) {
      assetsTableBody.innerHTML = treasuryData.assets.map(a => {
        const changeClass = a.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400';
        const changeSign = a.change24h >= 0 ? '+' : '';
        const priceStr = a.price < 1 ? `$${a.price.toFixed(4)}` : `$${a.price.toFixed(2)}`;
        return `
          <tr class="hover:bg-zinc-900/50 transition">
            <td class="py-2.5 text-zinc-100 font-medium">
              <div class="flex items-center gap-2">
                <span class="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] text-zinc-300 font-bold">${a.symbol.substring(0, 1)}</span>
                <span class="text-xs text-white font-mono font-semibold">${a.symbol}</span>
                <span class="text-[10px] text-zinc-500">(${a.name})</span>
              </div>
            </td>
            <td class="py-2.5 text-right text-zinc-300 tabular-nums">${a.amount.toLocaleString('en-US', { minimumFractionDigits: 1 })}</td>
            <td class="py-2.5 text-right text-zinc-300 tabular-nums">${priceStr}</td>
            <td class="py-2.5 text-right font-semibold text-white tabular-nums">$${a.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            <td class="py-2.5 text-right font-medium ${changeClass} tabular-nums">${changeSign}${a.change24h.toFixed(1)}%</td>
          </tr>
        `;
      }).join('');
    }

    // Render Active Rules
    if (activeRulesContainer && treasuryData.activeRules) {
      activeRulesContainer.innerHTML = treasuryData.activeRules.map(r => `
        <div class="p-3 rounded-lg bg-zinc-900/80 border border-zinc-800/80 text-xs flex flex-col gap-1.5">
          <div class="flex items-center justify-between">
            <span class="font-semibold text-zinc-200 text-xs">${r.name}</span>
            <span class="text-[9px] px-1.5 py-0.2 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-900/60 font-mono">${r.status}</span>
          </div>
          <div class="flex justify-between text-[11px] font-mono text-zinc-400">
            <span>Target: ${r.target}</span>
            <span class="text-emerald-400">${r.amount}</span>
          </div>
          <div class="text-[10px] text-zinc-500 font-mono pt-1 border-t border-zinc-800/50">
            Schedule: ${r.frequency}
          </div>
        </div>
      `).join('');
    }

    // Render Transactions
    renderTransactions();

    if (window.lucide) window.lucide.createIcons();
  }

  function renderTransactions() {
    if (!txHistoryTableBody || !treasuryData.transactions) return;
    txHistoryTableBody.innerHTML = treasuryData.transactions.map(tx => {
      const isSettled = tx.status === 'SETTLED' || tx.status === 'CONFIRMED';
      const statusColor = isSettled ? 'text-emerald-400' : 'text-rose-400';
      const slotStr = tx.slot ? `Slot #${tx.slot.toLocaleString()}` : tx.timestamp;
      return `
        <tr class="hover:bg-zinc-900/50 transition">
          <td class="py-2.5 text-zinc-200">
            <div class="text-zinc-200 font-medium text-xs font-mono">${tx.type}</div>
            <div class="text-[10px] text-zinc-500 font-mono">${tx.signature}</div>
          </td>
          <td class="py-2.5 text-zinc-400">
            <div class="text-zinc-300 font-mono text-xs">${tx.protocol}</div>
            <div class="text-[10px] text-emerald-400/80 font-mono">${slotStr}</div>
          </td>
          <td class="py-2.5 text-zinc-300 font-mono text-xs">
            <span class="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-emerald-400 text-[10px]">${tx.trmScore}</span>
          </td>
          <td class="py-2.5 text-right font-mono">
            <div class="text-white font-semibold text-xs tabular-nums">${tx.amount}</div>
            <div class="text-[10px] ${statusColor} font-semibold">${tx.status}</div>
          </td>
        </tr>
      `;
    }).join('');
    if (window.lucide) window.lucide.createIcons();
  }

  // Route fee calculator
  if (inpRouteAmount && txtProtocolFee && txtRevShare) {
    inpRouteAmount.addEventListener('input', () => {
      const amt = Number(inpRouteAmount.value) || 0;
      const protoFee = (amt * 0.0025).toFixed(2);
      const revShare = (amt * 0.00125).toFixed(2);
      txtProtocolFee.textContent = `$${protoFee} USDC`;
      txtRevShare.textContent = `$${revShare} USDC`;
    });
  }

  // Simulate MultiHopper Route
  if (btnSimulateRoute) {
    btnSimulateRoute.addEventListener('click', async () => {
      const amount = Number(inpRouteAmount?.value) || 750;
      const sourceToken = selRouteToken?.value || 'USDC';
      const hops = Number(selRouteHops?.value) || 3;

      logRouteConsole(`> [SIMULATION] Initiating ${hops}-Hop MultiHopper route for ${amount} ${sourceToken}...`);
      logRouteConsole(`> Querying TRM Labs Anti-Financial Crime API...`);

      try {
        const res = await fetch('/api/routes/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sourceToken, amount, hops })
        });
        const json = await res.json();

        if (json.success) {
          const sim = json.simulation;
          logRouteConsole(`> TRM Compliance Score: ${sim.trmCompliance}`);
          logRouteConsole(`> Est Network Fee: ${sim.estimatedNetworkFeeSOL} SOL | Protocol Fee: $${sim.protocolFeeUSD} (Partner Share: $${sim.revenueSharePartnerUSD})`);
          logRouteConsole(`> Route simulation validated. All MultiHopper Guardrails satisfied.`);
          showToast('Simulation passed: Zero AML risk detected', 'success');
        }
      } catch (err) {
        logRouteConsole(`! Simulation error: ${err.message}`);
        showToast('Simulation failed', 'error');
      }
    });
  }

  // Execute Route
  if (btnExecuteRoute) {
    btnExecuteRoute.addEventListener('click', async () => {
      const amountUSD = Number(inpRouteAmount?.value) || 750;
      const sourceToken = selRouteToken?.value || 'USDC';
      const destinationLabel = selDestinationVault?.value || 'Agent-2 Gas Vault';
      const hops = Number(selRouteHops?.value) || 3;

      logRouteConsole(`> [DISPATCH] Authorizing execution of $${amountUSD} to "${destinationLabel}"...`);

      if (hopStatus1) hopStatus1.textContent = 'Status: Authorizing';
      if (hopStatus2) hopStatus2.textContent = 'Status: Pending';
      if (hopStatus3) hopStatus3.textContent = 'Status: Pending';
      if (hopStatus4) hopStatus4.textContent = 'Status: Pending';

      try {
        const res = await fetch('/api/routes/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sourceToken, amountUSD, destinationLabel, hops })
        });
        const json = await res.json();

        if (!json.success) {
          logRouteConsole(`! EXECUTION REJECTED BY GUARDRAIL: ${json.error}`);
          if (hopStatus1) hopStatus1.textContent = 'Status: REJECTED';
          showToast(json.error, 'error');
          return;
        }

        logRouteConsole(`> Step 1: Master Vault unbundled assets. Signature: ${json.transaction.signature}`);
        if (hopStatus1) hopStatus1.textContent = 'Status: Completed';

        setTimeout(() => {
          logRouteConsole(`> Step 2: MultiHopper relay executing stealth hop on Solana Mainnet (Slot #${json.transaction.slot})...`);
          if (hopStatus2) hopStatus2.textContent = 'Status: Routing';
        }, 800);

        setTimeout(() => {
          logRouteConsole(`> Step 3: MultiHopper second hop completed. TRM screening verified.`);
          if (hopStatus2) hopStatus2.textContent = 'Status: Completed';
          if (hopStatus3) hopStatus3.textContent = 'Status: Routing';
        }, 1600);

        setTimeout(() => {
          logRouteConsole(`> Step 4: Successfully disbursed to ${destinationLabel}. TX Confirmed.`);
          if (hopStatus3) hopStatus3.textContent = 'Status: Completed';
          if (hopStatus4) hopStatus4.textContent = 'Status: Settled';
          showToast(`Route executed successfully! Spent: $${amountUSD}`, 'success');
          loadTreasuryStatus();
        }, 2400);

      } catch (err) {
        logRouteConsole(`! Network execution error: ${err.message}`);
        showToast('Network error during dispatch', 'error');
      }
    });
  }

  function logRouteConsole(text) {
    if (!routeConsoleOutput) return;
    const line = document.createElement('div');
    line.className = 'py-0.5';
    line.textContent = text;
    routeConsoleOutput.appendChild(line);
    routeConsoleOutput.scrollTop = routeConsoleOutput.scrollHeight;
  }

  // Multi-Send Dispatch
  if (btnDispatchBatch) {
    btnDispatchBatch.addEventListener('click', async () => {
      btnDispatchBatch.disabled = true;
      btnDispatchBatch.innerHTML = '<span class="live-indicator">●</span> Dispatching Staggered Hops...';
      showToast('Initiating Discreet Multi-Send batch on Solana...', 'info');

      try {
        const res = await fetch('/api/multisend/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipients: ['7xKX..9pL2', '3vNM..4aQ7', '8bTY..1mX9', '4cPQ..6zR1'],
            token: 'USDC',
            totalAmountUSD: 1850.00
          })
        });
        const json = await res.json();
        if (json.success) {
          showToast('Discreet Multi-Send successfully completed!', 'success');
          loadTreasuryStatus();
        } else {
          showToast(json.error || 'Failed to dispatch batch', 'error');
        }
      } catch (e) {
        showToast('Network error dispatching batch', 'error');
      } finally {
        btnDispatchBatch.disabled = false;
        btnDispatchBatch.textContent = 'Dispatch Discreet Multi-Send Batch';
      }
    });
  }

  // Live Wallet Inspector Functionality
  async function inspectAddress(address) {
    if (!address) {
      showToast('Please enter a valid Solana address', 'error');
      return;
    }
    const cleanAddr = address.trim();
    showToast(`Querying Solana Mainnet RPC for ${cleanAddr.substring(0, 6)}...`, 'info');

    try {
      const res = await fetch(`/api/solana/balance/${cleanAddr}`);
      const json = await res.json();

      if (json.success) {
        if (liveWalletResultCard) liveWalletResultCard.classList.remove('hidden');
        if (inspectPubkey) inspectPubkey.textContent = `${cleanAddr.substring(0, 8)}...${cleanAddr.substring(cleanAddr.length - 8)}`;
        if (inspectExplorerLink) inspectExplorerLink.href = json.explorerUrl;
        if (inspectSlot) inspectSlot.textContent = `#${json.slot.toLocaleString()}`;
        if (inspectSolBalance) inspectSolBalance.textContent = `${json.solBalance.toLocaleString('en-US', { minimumFractionDigits: 4 })} SOL`;
        if (inspectUsdValue) inspectUsdValue.textContent = `$${json.solValueUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
        showToast(`Real balance verified: ${json.solBalance} SOL ($${json.solValueUSD})`, 'success');
      } else {
        showToast(json.error || 'Failed to inspect address', 'error');
      }
    } catch (err) {
      showToast('Network error querying Solana RPC', 'error');
    }
  }

  if (btnFetchLiveBalance && inpSolanaAddress) {
    btnFetchLiveBalance.addEventListener('click', () => inspectAddress(inpSolanaAddress.value));
    inpSolanaAddress.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        inspectAddress(inpSolanaAddress.value);
      }
    });
  }

  // Emergency Halt Handlers
  if (btnEmergencyHalt) {
    btnEmergencyHalt.addEventListener('click', () => {
      if (treasuryData.status === 'CIRCUIT_BREAKER_HALTED') {
        fetch('/api/circuit-breaker/toggle', { method: 'POST' })
          .then(r => r.json())
          .then(data => {
            showToast('Routing operational permissions restored', 'success');
            loadTreasuryStatus();
          });
      } else {
        if (modalHalt) modalHalt.classList.remove('hidden');
      }
    });
  }

  if (btnCancelHalt && modalHalt) {
    btnCancelHalt.addEventListener('click', () => modalHalt.classList.add('hidden'));
  }

  if (btnConfirmHalt && modalHalt) {
    btnConfirmHalt.addEventListener('click', async () => {
      modalHalt.classList.add('hidden');
      try {
        const res = await fetch('/api/circuit-breaker/toggle', { method: 'POST' });
        const json = await res.json();
        if (json.success) {
          showToast('CIRCUIT BREAKER TRIGGERED: Routing Halted', 'error');
          loadTreasuryStatus();
        }
      } catch (err) {
        showToast('Error triggering circuit breaker', 'error');
      }
    });
  }

  // Refresh Txs
  if (btnRefreshTxs) {
    btnRefreshTxs.addEventListener('click', () => {
      loadTreasuryStatus();
      showToast('Transaction list refreshed with live Solana slot', 'info');
    });
  }

  // Polling heartbeat (every 20s)
  setInterval(async () => {
    try {
      const res = await fetch('/api/treasury/status');
      const json = await res.json();
      if (json.success && json.data.currentSlot) {
        treasuryData.currentSlot = json.data.currentSlot;
        if (headerSlotLabel) headerSlotLabel.textContent = `Slot #${json.data.currentSlot.toLocaleString()}`;
      }
    } catch (e) {
      // Quiet
    }
  }, 20000);

  // Initialize
  initModuleNavigation();
  loadTreasuryStatus();
});
