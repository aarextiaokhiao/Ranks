rankReqs=[
	// Number: Ranks 1 - 4
	{ num: 5 },
	{ num: 100 },
	{ num: 1e3 },
	{ num: 5e4 },

	// Cash: Ranks 5 - 6
	{ num: 2e6, money: 100 },
	{ num: 5e7, money: 2500 },

	// Research: Ranks 7 - 10
	{ num: 2e8, money: 1e4 },
	{ money: 15e3, research: 10 },
	{ num: 5e9, money: 2e5 },

	// Growth: Ranks 11 - 15
	{ num: 5e10, money: 2e6 },
	{ num: 5e11, money: 2e7 },
	{ num: 5e12, seedling: 10 },
	{ num: 1e14, seedling: 30 },
	{ num: 1e15, seedling: 80 },
]

function gameInit() {
	load(localStorage.getItem('saveRanks'))
	updated=true

	setInterval(() => {
		var newTime = new Date().getTime()
		var diff = (newTime - player.time) / 1000
		player.time = newTime

		try {
			gameTick(diff)
			setDisplays()
		} catch (e) {
			console.error('A game error has been occurred.', e)
		}
	}, 1e3 / 20)

	setInterval(() => {
		setElementHTML("title", (notifications.length ? "(!) " : "") + "Rank " + player.rank + " - " + format(player.num))
	}, 1000)

	if (!player.devMode) setInterval(save, 30000)
}

function gameTick(diff) {
	// Temp
	updateTemp()

	// Gameplay
	player.num+=FUEL.calcRelativeTick(diff, 0) * getNPS(true)
	player.totalNum+=FUEL.calcRelativeTick(diff, 0) * getNPS(true)
	RESEARCH.tick(diff)
	GROWTH.tick(diff)
	rankUp()

	FUEL.tick(diff)

	player.timePlayed+=diff
	player.rankTime+=diff
	delete player.offline
}

function getNPS(noFuel) {
	let r = temp.mults.total * temp.mults.money
	r *= RESEARCH.boost(0)
	r *= GROWTH.boost(0)

	if (!noFuel && FUEL.isActivated(0)) r *= FUEL.factorEff(0)
	return r
}

function updateRankText() {
	var value='Rank '+player.rank
	var req = rankReqs[player.rank-1]
	if (req !== undefined) {
		value = value + ' - <b>Next</b>: '
		nextRank = ''
		for (var [id, amt] of Object.entries(req)) {
			if (nextRank != '') nextRank += ', '
			nextRank += CURRENCIES[id].display(amt)
		}
		value = value + nextRank
	}
	setElementHTML('rank',value)

	var rankTimes = ''
	var lastData = [1, 0]
	for (var [i, time] of Object.entries(player.rankTimes)) {
		if (i - lastData[0] > 1) rankTimes += `<s>(${i - lastData[0] - 1} ranks omitted)</s><br>`
		rankTimes += `<b>To Rank ${i}:</b> ` + formatTimeShort(time - lastData[1])
		rankTimes += '<br>'

		lastData = [i, time]
	}
	setElementHTML('rankTimes', rankTimes)
}

function rankUp() {
	var req = rankReqs[player.rank-1]
	if (req == undefined) return

	for (var id in req) {
		if (CURRENCIES[id].value < req[id]) return
	}

	player.rank++
	player.rankTime=0
	player.rankTimes[player.rank] = player.timePlayed

	var featureUnlocks = { 5: "Cash", 7: "Research", 11: "Growth" }
	if (featureUnlocks[player.rank]) notify(featureUnlocks[player.rank] + " is unlocked!")
	else notify("Ranked up to " + player.rank + "!")
	
	updateRankText()
}

function buyUpgrade(type, tier) {
	let cost = temp.costs[type][tier]
	let curr = CURRENCIES[type == "gens" ? "money" : "num"]

	if (curr.value < cost) return
	curr.value -= cost

	player[type][tier] += 1

	updateCosts()
}

function getSacrificeGain(noFuel) {
	let r = 60 * RESEARCH.boost(1)
	if (!noFuel && FUEL.isActivated(3)) r *= FUEL.factorEff(3)

	return r
}

function sacrifice() {
	if (player.num < temp.costs.sac) return
	player.num = 0
	player.sacTime += getSacrificeGain()
}

function timewarp(id) {
	let amt = getSacrificeGain()
	if (player.sacTime < amt) return

	player.num += amt * getNPS()
	player.totalNum += amt * getNPS()
	player.sacTime -= amt
}

let EXCHANGE = {
	data: [
		[
			// 20,000 Number <-> 1 Money
			[ "num", 2e4 ],
			[ "money", 1 ],
		], [
			// Money <-> 1 Seedling
			[ "money", 1e300 ],
			[ "seedling", 1e300 ],
		]
	],
	exchange(data) {
		// Get variables.
		let inputCost = data.data[0][1]
		let inputCurr = CURRENCIES[data.data[0][0]]

		// Fails if you don't have enough.
		if (inputCurr.value < inputCost) return

		// Calculate bulk.
		let bulk = 1
		if (data.percentage) bulk = Math.max(bulk, Math.floor(inputCurr.value / inputCost / 2))

		// Exchange.
		let outputCost = data.data[1][1]
		let outputCurr = CURRENCIES[data.data[1][0]]
		inputCurr.value -= inputCost * bulk
		outputCurr.value += outputCost * bulk
	},
	quickExchange(type, id) {
		let data = EXCHANGE.data[type]
		if (id == 1 || id == 3) {
			data = [data[1], data[0]]
		}
		EXCHANGE.exchange({
			data,
			percentage: id >= 2
		})
	},
	setupHTML(i) {
		let data = EXCHANGE.data[i]

		setElementHTML("exchange_" + i, `
			<div id='exchange_${i}_input'></div>
			<div class='upgrades'>
				<button id='exchange_${i}_0' onClick='EXCHANGE.quickExchange(${i}, 0)'></button>
				<button id='exchange_${i}_1' onClick='EXCHANGE.quickExchange(${i}, 1)'></button>
				<button class='bigButton' onClick='EXCHANGE.quickExchange(${i}, 2)'>50% of ${CURRENCIES[data[0][0]].title} ⭢ ${CURRENCIES[data[1][0]].title}</button>
				<button class='bigButton' onClick='EXCHANGE.quickExchange(${i}, 3)'>50% of ${CURRENCIES[data[1][0]].title} ⭢ ${CURRENCIES[data[0][0]].title}</button>
			</div>
		`)
	},
	updateHTML(i) {
		let data = EXCHANGE.data[i]
		setElementHTML(`exchange_${i}_input`, CURRENCIES[data[0][0]].display(CURRENCIES[data[0][0]].value))

		setElementHTML(`exchange_${i}_0`, CURRENCIES[data[0][0]].display(data[0][1]) + " ⭢ " + CURRENCIES[data[1][0]].display(data[1][1]))
		setElementClass(`exchange_${i}_0`, { bigButton: true, locked: CURRENCIES[data[0][0]].value < data[0][1] })

		setElementHTML(`exchange_${i}_1`, CURRENCIES[data[1][0]].display(data[1][1]) + " ⭢ " + CURRENCIES[data[0][0]].display(data[0][1]))
		setElementClass(`exchange_${i}_1`, { bigButton: true, locked: CURRENCIES[data[1][0]].value < data[1][1] })
	}
}

let CURRENCIES = {
	num: {
		get value() {
			return player.num
		},
		set value(x) {
			player.num = x
		},
		title: "number",
		display: (x) => format(x)
	},
	money: {
		get value() {
			return player.money
		},
		set value(x) {
			player.money = x
		},
		title: "money",
		display: (x) => formatMoney(x)
	},
	research: {
		get value() {
			return player.research.amt
		},
		set value(x) {
			player.research.amt = x
		},
		title: "research",
		display: (x) => format(x, 0) + " research"
	},
	seedling: {
		get value() {
			return player.growth.seedling
		},
		set value(x) {
			player.growth.seedling = x
		},
		title: "seedling",
		display: (x) => "₴" + format(x)
	}
}

let FUEL = {
	//Data
	boosts: [
		{
			title: "Number",
			rank_req: 6,
			mult: 3,
			cost_amt: 200,
			cost_res: "money"
		}, {
			title: "Research",
			rank_req: 8,
			mult: 3,
			cost_amt: 2e8,
			cost_res: "num"
		}, {
			title: "Research XP",
			rank_req: 9,
			mult: 2,
			cost_amt: 1e4,
			cost_res: "money"
		}, {
			title: "Stored Time",
			rank_req: 10,
			mult: 1.5,
			cost_amt: 1,
			cost_res: "research"
		}, {
			title: "Growth",
			rank_req: 12,
			mult: 3,
			cost_amt: 0.5,
			cost_res: "seedling"
		}
	],

	//Gameplay
	calcRelativeTick(dt, i) {
		if (this.isActivated(i)) dt += Math.min(dt, player.fuels.time[i]) * (this.factorEff(i) - 1)
		return dt
	},
	tick(dt) {
		if (player.rank < 6) return

		let times = player.fuels.time
		for (var i in times) {
			if (this.isActivated(i)) {
				times[i] = Math.max(times[i] - dt, 0)
				if (times[i] == 0) notify('[Fuels] ' + this.boosts[i].title + ' boost has run out!')
			}
		}
	},
	fill(i) {
		let boost = FUEL.boosts[i]
		if (CURRENCIES[boost.cost_res].value < boost.cost_amt) return

		CURRENCIES[boost.cost_res].value -= boost.cost_amt
		player.fuels.time[i] = Math.min(player.fuels.time[i] + 120, this.fuelCap())
	},
	fillAll() {
		for (var [i, j] of Object.entries(FUEL.boosts)) if (player.rank >= j.rank_req) FUEL.fill(i)
	},
	isActivated(i) {
		if (player.fuels.on == 0) return
		if (player.fuels.on == 1 && player.offline) return
		return player.fuels.time[i] > 0
	},
	factorEff(i) {
		return FUEL.boosts[i].mult * temp.mults.fuel
	},
	fuelCap() {
		return 300 * RESEARCH.boost(2)
	},

	//HTML
	setup() {
		let h = ``
		for (var [i, boost] of Object.entries(this.boosts)) {
			h += `<div class="fuel" id="fuel_${i}">
				<b class='effect' id="fuel_${i}_eff">???x</b> ${boost.title}
				<hr>
				<div id="fuel_${i}_amt"></div>
				<button class='bigButton' id="fuel_${i}_btn" onclick="FUEL.fill(${i})"></button>
			</div>`
		}
		setElementHTML("fuel_boosts", h)		
	},
	html() {
		setElementDisplay("fuel_div", player.rank >= 6)
		if (player.rank < 6) return

		let fuel_cap = this.fuelCap()
		for (var [i, boost] of Object.entries(this.boosts)) {
			setElementDisplay("fuel_" + i, player.rank >= boost.rank_req)
			if (player.rank >= boost.rank_req) {
				showElement("fuel_" + i)
				setElementHTML("fuel_" + i + "_amt", `
					<b>Fuel</b>: ${formatTimeShort(player.fuels.time[i])} / ${formatTimeShort(fuel_cap)}
				`)
				setElementHTML("fuel_" + i + "_eff", format(this.factorEff(i)) + "x")
				setElementHTML("fuel_" + i + "_btn", `
					<h3>Fill 2m</h3>
					Cost: ${CURRENCIES[boost.cost_res].display(boost.cost_amt)}
				`)
				setElementClass("fuel_" + i + "_btn", { bigButton: true, locked: CURRENCIES[boost.cost_res].value < boost.cost_amt })
			}

			setElementHTML('fuel_mode', `Toggle: ` + ["Paused", "Online", "On"][player.fuels.on])
			setElementDisplay("fuel_fill", player.rank >= 11, "inline")
		}

		setElementHTML("fuel_eff", `
			<b class='effect'>${format(temp.mults.fuel)}x</b>
			Efficiency Factor			
		`)
	},
}