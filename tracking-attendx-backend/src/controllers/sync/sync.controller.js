const ActivityLog = require("../../models/activityLog.model");
const { toIST } = require("../../utils/istTime.util");

// GET /api/sync/status?pendingCount=
// Last sync time + (optionally) how many offline items are still
// pending locally.
//
// pendingItemsCount backend khud calculate nahi karta — ye sirf client
// jo bhejta hai wahi echo hota hai, kyunki offline queue device-side hi
// maintain hoti hai (backend ko pata hi nahi hota client ke paas abhi
// kitne unsynced items pade hain).
exports.getSyncStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const pendingCount = req.query.pendingCount !== undefined ? Number(req.query.pendingCount) : "";

    const lastLog = await ActivityLog.findOne({ user: userId }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: {
        lastSyncAt: lastLog ? lastLog.createdAt : null,
        lastSyncAtIST: lastLog ? toIST(lastLog.createdAt) : null,
        syncedAt: new Date(),
        syncedAtIST: toIST(new Date()),
        pendingItemsCount: pendingCount,
      },
    });
  } catch (error) {
    console.error("GET SYNC STATUS ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};
