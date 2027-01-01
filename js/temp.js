let temp = {
	costs: {
		mults: [],
		gens: []
	},
	mults: {
		fuel: 1,
		total: 1
	},
	research: {
		lvl: [],
		eff: []
	},
	growth: {
		slot_eff: [1, 1, 1, 1],
		on_harvest: [],
	},
}

function updateCosts() {
	var firstCosts = [10, 50, 500, 5e8]
	for (var i = 0; i < 4; i++) {
		temp.costs.mults[i] = firstCosts[i] * Math.pow(1.5, player.mults[i])
	}

	temp.costs.sac = getNPS() * 45

	for (var i = 0; i < 3; i++) {
		temp.costs.gens[i] = Math.ceil(Math.pow(1.7, player.gens[i]) * Math.pow(5, i))
	}

	// EXCHANGE.data[1] handles the exchange for Money <-> Seedlings.
	EXCHANGE.data[1][0][1] = getNPS(true) * getSacrificeGain(true) * FUEL.factorEff(0) * FUEL.factorEff(3) / 1e4
	EXCHANGE.data[1][1][1] = RESEARCH.boost(5) * GROWTH.boost(3)
}

function updateMults() {
	var base_exp = RESEARCH.boost(3)
	var total = 1
	for (var i = 0; i < 4; i++) {
		var mult = 1 + player.mults[i] / 2
		mult *= Math.pow(base_exp, player.mults[i])

		temp.mults[i] = mult
		total *= mult
	}
	temp.mults.total = total

	var total = 1
	for (var i = 0; i < 3; i++) {
		var mult = player.gens[i] / 2
		total += mult
	}
	temp.mults.money = total

	temp.mults.fuel = RESEARCH.boost(7)
}

function updateTemp() {
	RESEARCH.temp()
	GROWTH.temp()
	updateMults()
	updateCosts()
}