import Car from "../models/car.model.js";
import Inquiry from "../models/inquiry.model.js";
import InspectionBooking from "../models/inspectionBooking.model.js";
import Favorite from "../models/favorite.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

/**
 * @desc    Get aggregated Seller Dashboard overview (listings, inquiries, inspections, buyer saves)
 * @route   GET /api/v1/seller-dashboard
 * @access  Private (Authenticated User / Seller)
 */
export const getSellerDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [carsRaw, inquiriesRaw] = await Promise.all([
    Car.find({ seller: userId }).sort({ createdAt: -1 }).lean(),
    Inquiry.find({ seller: userId, deletedBySeller: { $ne: true } })
      .populate("car", "title make model year price images city status")
      .populate("buyer", "name phoneNumber avatar")
      .sort({ lastMessageAt: -1 })
      .lean(),
  ]);

  const carIds = carsRaw.map((c) => c._id);

  const [inspectionsRaw, favoriteCountsRaw] = await Promise.all([
    carIds.length > 0
      ? InspectionBooking.find({ car: { $in: carIds } })
          .populate("hub", "city name address")
          .populate("car", "title make model year price images")
          .populate("user", "name phoneNumber")
          .sort({ preferredDate: -1 })
          .lean()
      : Promise.resolve([]),
    carIds.length > 0
      ? Favorite.aggregate([
          { $match: { car: { $in: carIds } } },
          { $group: { _id: "$car", count: { $sum: 1 } } },
        ])
      : Promise.resolve([]),
  ]);

  const favoriteCountMap = {};
  let totalFavorites = 0;
  for (const row of favoriteCountsRaw) {
    const key = String(row._id);
    favoriteCountMap[key] = row.count;
    totalFavorites += row.count;
  }

  const inquiryCountMap = {};
  const unreadInquiryMap = {};
  let totalUnreadInquiries = 0;
  for (const inq of inquiriesRaw) {
    const carKey = String(inq.car?._id || inq.car || "");
    if (!carKey) continue;
    inquiryCountMap[carKey] = (inquiryCountMap[carKey] || 0) + 1;
    const unread = Number(inq.unreadBySeller || 0);
    if (unread > 0) {
      unreadInquiryMap[carKey] = (unreadInquiryMap[carKey] || 0) + unread;
      totalUnreadInquiries += unread;
    }
  }

  const latestInspectionMap = {};
  for (const booking of inspectionsRaw) {
    const carKey = String(booking.car?._id || booking.car || "");
    if (carKey && !latestInspectionMap[carKey]) {
      latestInspectionMap[carKey] = {
        _id: booking._id,
        status: booking.status,
        grade: booking.grade,
        score: booking.score,
        hubName: booking.hub?.name || "",
        hubCity: booking.hub?.city || "",
        preferredDate: booking.preferredDate,
        timeSlot: booking.timeSlot,
      };
    }
  }

  const counts = {
    all: carsRaw.length,
    published: 0,
    pending_review: 0,
    draft: 0,
    rejected: 0,
    sold: 0,
  };

  let publishedPortfolioValue = 0;
  const listings = carsRaw.map((car) => {
    const status = car.status || "draft";
    if (Object.prototype.hasOwnProperty.call(counts, status)) {
      counts[status] += 1;
    }
    if (status === "published" && typeof car.price === "number") {
      publishedPortfolioValue += car.price;
    }

    const carKey = String(car._id);
    return {
      ...car,
      id: carKey,
      image: Array.isArray(car.images) && car.images.length > 0 ? car.images[0] : "",
      inquiryCount: inquiryCountMap[carKey] || 0,
      unreadInquiryCount: unreadInquiryMap[carKey] || 0,
      favoritesCount: favoriteCountMap[carKey] || 0,
      latestInspection: latestInspectionMap[carKey] || null,
    };
  });

  const formattedInquiries = inquiriesRaw.map((inq) => {
    const car = inq.car || {};
    const buyer = inq.buyer || {};
    return {
      id: String(inq._id),
      carId: car._id ? String(car._id) : null,
      carTitle: car.title || "Vehicle Listing",
      carPrice: car.price || 0,
      carImage: Array.isArray(car.images) && car.images.length > 0 ? car.images[0] : "",
      buyerName: buyer.name || "Interested Buyer",
      buyerPhone: buyer.phoneNumber || inq.phone || "",
      lastMessage: inq.lastMessage || inq.message || "",
      lastMessageAt: inq.lastMessageAt || inq.updatedAt || inq.createdAt,
      unreadCount: Number(inq.unreadBySeller || 0),
      status: inq.status || "unread",
      link: `/inquiries?id=${inq._id}`,
    };
  });

  const formattedInspections = inspectionsRaw.map((booking) => {
    const car = booking.car || {};
    const hub = booking.hub || {};
    return {
      id: String(booking._id),
      carId: car._id ? String(car._id) : null,
      carTitle: car.title || booking.vehicleLabel || "Vehicle",
      carImage: Array.isArray(car.images) && car.images.length > 0 ? car.images[0] : "",
      hubName: hub.name || "AutoBazaar Hub",
      hubCity: hub.city || booking.registrationCity || "Pakistan",
      preferredDate: booking.preferredDate,
      timeSlot: booking.timeSlot,
      status: booking.status,
      grade: booking.grade,
      score: booking.score,
      bookingType: booking.bookingType,
      requesterName: booking.user?.name || "User",
    };
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        sellerProfile: {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
          city: req.user.city || "Lahore",
        },
        stats: {
          totalListings: carsRaw.length,
          publishedCount: counts.published,
          pendingCount: counts.pending_review,
          draftCount: counts.draft,
          rejectedCount: counts.rejected,
          soldCount: counts.sold,
          totalInquiries: formattedInquiries.length,
          unreadInquiries: totalUnreadInquiries,
          totalFavorites,
          totalInspections: formattedInspections.length,
          publishedPortfolioValue,
        },
        counts,
        listings,
        inquiries: formattedInquiries,
        inspections: formattedInspections,
      },
      "Seller dashboard retrieved successfully"
    )
  );
});

