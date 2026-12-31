let GROWTH = {
	// Boosts
	boost_sel: 0,
	boosts: [
		{
			title: "Number",
			abb: "Nu",
			eff: xp => Math.log10(xp / 60 + 1) + 1,
			cost: 1,
		}, {
			title: "Research",
			abb: "Rs",
			eff: xp => Math.log10(xp / 60 + 1) / 3 + 1,
			cost: 3,
		}, {
			title: "Research XP",
			abb: "XP",
			eff: xp => Math.log10(xp / 1e4 + 1) / 2 + 1,
			cost: 9,
		}, {
			title: "Seedling",
			abb: "Sd",
			eff: xp => Math.log10(xp / 1e4 + 1) / 2 + 1,
			cost: 27,
		}, {
			title: "Stored Time",
			abb: "Ti",
			eff: xp => Math.log10(xp / 1e5 + 1) / 5 + 1,
			cost: 81,
		}
	],
	boost(id) {
		return player.growth.boost[id]
	},
	potential_boost(i) {
		let slot = player.growth.slots[i]
		if (slot.boost == -1) return 0

		let r    = GROWTH.boosts[slot.boost].eff(slot.xp)
		let mult = RESEARCH.boost(6)
		if (mult > 1 && r > 1) r = (r - 1) * mult + 1
		return r
	},

	//Gameplay
	tick(dt) {
		if (player.rank < 11) return

		dt = FUEL.calcRelativeTick(dt, 4) * this.speed(true)
		for (var [i, j] of Object.entries(player.growth.slots)) {
			if (j.boost == -1) continue

			let r = dt
			if (i == 3) r *= 3 * RESEARCH.boost(8)
			j.xp += r
		}
	},
	click_slot(i) {
		let slot = player.growth.slots[i]
		let boost = GROWTH.boosts[slot.boost == -1 ? GROWTH.boost_sel : slot.boost]

		if (slot.boost == -1) {
			if (player.growth.seedling < boost.cost) return
			player.growth.seedling -= boost.cost

			slot.boost = GROWTH.boost_sel
			slot.xp = 0
		} else {
			player.growth.boost[slot.boost] = Math.max(player.growth.boost[slot.boost], GROWTH.potential_boost(i))
			slot.boost = -1
		}
	},
	speed(noFuel) {
		let r = RESEARCH.boost(4)
		if (FUEL.isActivated(4) && !noFuel) r *= FUEL.factorEff(4)

		return r
	},

	//HTML
	html() {
		EXCHANGE.updateHTML(1)

		setElementHTML("growth_speed", format(GROWTH.speed()) + "x Growth")
		setElementHTML("seedling", "Seedling: ₴" + format(player.growth.seedling))

		for (var [i, j] of Object.entries(GROWTH.boosts)) {
			setElementClass("growth_boost_" + i, {
				bold: GROWTH.boost_sel == i && player.growth.seedling >= j.cost,
				locked: player.growth.seedling < j.cost
			})
			setElementHTML("growth_boost_" + i, `
				<h1>[${j.abb}] ${j.title + (GROWTH.boost_sel == i ? " - Selected" : "")}</h1>
				Best: ${format(GROWTH.boost(i))}x<hr>
				Cost: ₴${j.cost}
			`)
		}

		for (var [i, j] of Object.entries(player.growth.slots)) {
			let r = ""
			setElementClass("growth_slot_" + i, {
				growth_btn: true,
				bold: j.boost != -1
			})
			if (j.boost != -1) {
				let data = GROWTH.boosts[j.boost]
				r = `
					<h1>[${data.abb}]</h1><hr>
					Growing...<br>
					(${format(GROWTH.potential_boost(i))}x)
				`
			} else {
				r = "(empty)"
			}

			if (i == 3) r += `<br>[sunlight: x${format(RESEARCH.boost(8) * 3)} grow]`
			setElementHTML("growth_slot_" + i, r)
		}
		
	},
}