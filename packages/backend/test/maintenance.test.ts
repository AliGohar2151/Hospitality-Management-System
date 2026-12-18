import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { initializeDatabase, seedDatabase } from "@workspace/database"
import { FrontOfficeBackend } from "../src/services/index"

test("Maintenance & Engineering Department — Complete Integration Suite", async (t) => {
  const db = new DatabaseSync(":memory:")
  db.exec("PRAGMA foreign_keys = ON;")
  initializeDatabase(db)
  seedDatabase(db)
  const fo = new FrontOfficeBackend(db)

  await t.test("1. Idempotent Seeding & Live KPI Rollup", () => {
    const assets = fo.maintenance.listAssets()
    const pmSchedules = fo.maintenance.listPmSchedules()
    const utilityLogs = fo.maintenance.listUtilityLogs()
    const spareParts = fo.maintenance.listSpareParts()
    const workOrders = fo.maintenance.listWorkOrders()

    assert.equal(assets.length, 6)
    assert.equal(pmSchedules.length, 5)
    assert.equal(utilityLogs.length, 5)
    assert.equal(spareParts.length, 8)
    assert.ok(workOrders.length >= 4)

    const summary = fo.maintenance.getSummary()
    assert.equal(summary.total_assets_count, 6)
    assert.ok(summary.overdue_pm_count >= 1)
    assert.ok(summary.low_stock_parts_count >= 2)
    assert.ok(summary.total_utility_cost_pkr > 0)
  })

  await t.test(
    "2. Work Order OOO Room Block -> Dispatch -> Completion & VD Release",
    () => {
      const rooms = fo.rooms.listRooms()
      const targetRoom = rooms.find((r) => r.room_number === "101") ?? rooms[0]
      assert.ok(targetRoom, "Expected seeded room to exist")

      const created = fo.maintenance.createWorkOrder({
        requested_by_agent: "FO Duty Supervisor",
        room_id: targetRoom.id,
        location: `Room ${targetRoom.room_number} - Main Breaker`,
        priority_level: "EMERGENCY",
        category: "ELECTRICAL",
        issue_description: "Main room distribution panel overheating",
        mark_room_ooo: true,
      })

      assert.equal(created.status, "OPEN")
      assert.equal(created.room_number, targetRoom.room_number)

      const oooRoom = fo.rooms.getRoomById(targetRoom.id)
      assert.equal(oooRoom?.pms_status, "OOO")

      const dispatched = fo.maintenance.dispatchWorkOrder(
        created.id,
        "Engr. Kamran Siddiqui"
      )
      assert.equal(dispatched.status, "IN_PROGRESS")
      assert.equal(dispatched.assigned_technician, "Engr. Kamran Siddiqui")
      assert.ok(dispatched.time_dispatched)

      const completed = fo.maintenance.completeWorkOrder(created.id, {
        action_taken: "Replaced faulty 32A breaker and tightened busbar terminals",
        parts_used: "1x Schneider 32A 2-Pole MCB",
        cost_pkr: 3200,
        technician_signature: "Kamran Siddiqui",
        front_desk_acceptance: "FO Agent Sarah M.",
        release_room_to_vd: true,
      })

      assert.equal(completed.status, "COMPLETED")
      assert.equal(completed.cost_pkr, 3200)
      assert.equal(completed.parts_used, "1x Schneider 32A 2-Pole MCB")
      assert.ok(completed.time_completed)

      const releasedRoom = fo.rooms.getRoomById(targetRoom.id)
      assert.equal(releasedRoom?.pms_status, "VD")
    }
  )

  await t.test(
    "3. Asset Registration, Condition Update & PM Auto-Advancement",
    () => {
      const asset = fo.maintenance.createAsset({
        name: "Basement Sump Pump #2",
        category: "PLUMBING",
        location: "Basement Sump Pit",
        manufacturer_model: "Grundfos Unilift KP",
      })
      assert.equal(asset.condition, "OPERATIONAL")

      const updatedAsset = fo.maintenance.updateAssetCondition(asset.id, {
        condition: "NEEDS_SERVICE",
        notes: "Float switch chatter noted",
      })
      assert.equal(updatedAsset.condition, "NEEDS_SERVICE")

      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
      const pm = fo.maintenance.createPmSchedule({
        asset_id: asset.id,
        asset_name: asset.name,
        task_title: "Clean sump basket & test float switch",
        category: "PLUMBING",
        frequency: "MONTHLY",
        assigned_technician: "Tech. Sajid Mehmood",
        next_due_date: yesterday,
      })
      assert.equal(pm.status, "OVERDUE")

      const completedPm = fo.maintenance.completePmSchedule(pm.id, {
        completed_by: "Tech. Sajid Mehmood",
        remarks: "Basket cleared; float switch calibrated",
      })
      const todayStr = new Date().toISOString().slice(0, 10)
      assert.equal(completedPm.last_completed_date, todayStr)
      assert.ok(completedPm.next_due_date > todayStr)
      assert.equal(completedPm.status, "SCHEDULED")

      // Linked asset with NEEDS_SERVICE recovers to OPERATIONAL on PM completion
      const refreshedAsset = fo.maintenance
        .listAssets()
        .find((a) => a.id === asset.id)
      assert.equal(refreshedAsset?.condition, "OPERATIONAL")
    }
  )

  await t.test(
    "4. Utility Energy Log Auto-Cost & Spare Parts Negative-Stock Guard",
    () => {
      const log = fo.maintenance.createUtilityLog({
        shift: "NIGHT",
        recorded_by: "Night Duty Engineer",
        grid_electricity_kwh: 1000,
        solar_generation_kwh: 0,
        generator_runtime_hrs: 1,
        generator_fuel_liters: 30,
        water_tank_level_pct: 91,
        water_pump_pressure_psi: 52,
        chiller_supply_temp_c: 6.8,
        chiller_return_temp_c: 11.2,
        gas_units_consumed: 20,
        remarks: "Night audit utility check",
      })
      // 1000*55 + 30*280 + 20*120 = 55000 + 8400 + 2400 = 65800
      assert.equal(log.estimated_cost_pkr, 65800)

      const part = fo.maintenance.createSparePart({
        item_name: "40A 3-Pole Contactor",
        category: "ELECTRICAL",
        unit: "pcs",
        current_stock: 4,
        min_par_level: 2,
        unit_cost_pkr: 4200,
        storage_location: "Eng Store Bin C2",
      })
      assert.equal(part.current_stock, 4)

      const issued = fo.maintenance.adjustSparePartStock(part.id, -2)
      assert.equal(issued.current_stock, 2)

      const restocked = fo.maintenance.adjustSparePartStock(part.id, 5)
      assert.equal(restocked.current_stock, 7)

      assert.throws(() => {
        fo.maintenance.adjustSparePartStock(part.id, -10)
      }, /Insufficient stock/)
    }
  )
})
