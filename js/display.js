/* ELEMENTS */
function el(id) {
	return document.getElementById(id)
}

function setElementHTML(elem,id) {
	el(elem).innerHTML=id
}

function showElement(elem,id='block') {
	el(elem).style.display=id
}

function hideElement(elem) {
	el(elem).style.display='none'
}

function setElementDisplay(elem, bool, type = "block") {
	el(elem).style.display = bool ? type : "none"
}

function setElementClass(elem, data) {
	let r = ""
	for (var [i, bool] of Object.entries(data)) {
		if (bool) r += i + " "
	}

	el(elem).className=r
}

/* TABS */
var tab = 'number'
var menuOpen = false
function switchTab(tabName) {
	hideElement('tab_'+tab)
	showElement('tab_'+tabName, tabName == "growth" ? "flex" : "block")

	tab = tabName
	setDisplays()
}

function switchMenu() {
	menuOpen = !menuOpen

	setElementDisplay("tabs_gameplay", !menuOpen, "")
	setElementDisplay("tabs_menu", menuOpen, "")
	switchTab(menuOpen ? "options" : "number")
}

/* TICK */
function setDisplays() {
	// Displays
	setElementDisplay('tab_btn_money', player.rank >= 5, "table-cell")
	setElementDisplay('tab_btn_research', player.rank >= 7, "table-cell")
	setElementDisplay('tab_btn_growth', player.rank >= 11, "table-cell")

	setElementDisplay('numberSmall', tab != 'number')

	if (tab=='number') {
		setElementHTML('nps', "+"+format(getNPS())+"/s")
		setElementHTML('number',format(player.num))
		for (var i = 0; i < 4; i++) {
			let rank_req = player.rank >= [2, 3, 4, 8][i]
			setElementDisplay('mult' + i, rank_req)
			if (rank_req) {
				setElementHTML('mult' + i, `
					<h3>Increase multiplier</h3>
					${format(temp.mults[i], 1, true)}x<br>
					Cost: ${format(temp.costs.mults[i])}
				`)
				setElementClass('mult' + i, { bigButton: true, locked: player.num < temp.costs.mults[i] })
			}
		}

		setElementDisplay('sacsection', player.rank >= 4)
		if (player.rank >= 4) {
			setElementHTML('sacTime', `${formatTime(player.sacTime)} stored`)
			setElementHTML('sacBtn', `
				<h3>Sacrifice for +${formatTimeShort(getSacrificeGain())}</h3>
				Cost: ${format(temp.costs.sac)}
			`)
			setElementHTML('sacBtn2', `Use +${formatTimeShort(getSacrificeGain())}`)
	
			setElementClass('sacBtn', { bigButton: true, locked: player.num < temp.costs.sac })
			setElementClass('sacBtn2', { bigButton: true, locked: player.sacTime < getSacrificeGain() })
		}
	} else {
		setElementHTML('numberSmall',format(player.num))
	}
	if (tab=='stats') {
		setElementHTML('timePlayed','You have played for '+formatTime(player.timePlayed)+'.')
		setElementHTML('totalNumber','You increased the number by '+format(player.totalNum)+' in total.')
		setElementHTML('timeRank','You ranked up '+formatTime(player.rankTime)+' ago.')
	}
	if (tab=='money') {
		setElementHTML('money', formatMoney(player.money))
		setElementHTML('moneyMult', `<b class='effect'>${format(temp.mults.money, 1, true)}x</b> Number production`)
		for (var i = 0; i < 3; i++) {
			setElementHTML('fuelMode', `Toggle: ` + ["Paused", "Online", "On"][player.fuels.on])
			setElementHTML('gen' + i,`
				<h3>+.5x Multiplier</h3>
				Cost: ${formatMoney(temp.costs.gens[i])}
			`)
			setElementClass('gen' + i, { bigButton: true, locked: player.money < temp.costs.gens[i] })
		}
		EXCHANGE.updateHTML(0)
		FUEL.html()
	}
	if (tab=='research') {
		RESEARCH.html()
	}
	if (tab=='growth') {
		GROWTH.html()
	}
}

/* PAGES */
var page = 0
function switchPage(i) {
	hideElement('page_'+page)
	showElement('page_'+i)
	page = i
}

/* NOTIFICATIONS */
var notifications = []
function notify(msg) {
	notifications.push(msg)

	setElementHTML('notify_box', "<h2>" + msg + "</h2>"
		+ "(click to close)")
	showElement('notify_box')
}

function closeNotify() {
	notifications.pop()

	var msg = notifications[notifications.length - 1]
	if (msg === undefined) hideElement("notify_box")
	else {
		setElementHTML('notify_box', "<h2>" + msg + "</h2>"
		+ "(click to close)")
	}
}