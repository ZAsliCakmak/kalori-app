import SwiftUI
import WidgetKit

// Uygulamanın App Group'a bıraktığı bugünkü özet (src/lib/widget.ts ile aynı grup adı)
let appGroup = "group.com.kalori.dersprojesi"

struct DayData {
  var left = 0, eaten = 0, goal = 0
  var protein = 0, carbs = 0, fat = 0
  var proteinGoal = 1, carbsGoal = 1, fatGoal = 1
  var waterMl = 0, waterGoalMl = 2500
  var hasData = false

  static func load() -> DayData {
    var d = DayData()
    guard let dict = UserDefaults(suiteName: appGroup)?.dictionary(forKey: "today") else { return d }
    func i(_ k: String) -> Int { (dict[k] as? NSNumber)?.intValue ?? 0 }
    d.left = i("left"); d.eaten = i("eaten"); d.goal = max(1, i("goal"))
    d.protein = i("protein"); d.carbs = i("carbs"); d.fat = i("fat")
    d.proteinGoal = max(1, i("proteinGoal")); d.carbsGoal = max(1, i("carbsGoal")); d.fatGoal = max(1, i("fatGoal"))
    d.waterMl = i("waterMl"); d.waterGoalMl = max(1, i("waterGoalMl"))
    // Dünden kalan veri gösterilmesin
    if let t = (dict["updated"] as? NSNumber)?.doubleValue {
      d.hasData = Calendar.current.isDateInToday(Date(timeIntervalSince1970: t / 1000))
    }
    if !d.hasData { d.left = d.goal; d.eaten = 0; d.protein = 0; d.carbs = 0; d.fat = 0; d.waterMl = 0 }
    return d
  }
}

struct Entry: TimelineEntry {
  let date: Date
  let data: DayData
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> Entry {
    Entry(date: .now, data: DayData(left: 1203, eaten: 78, goal: 1281, protein: 6, carbs: 1, fat: 5, proteinGoal: 96, carbsGoal: 144, fatGoal: 36, waterMl: 1750, waterGoalMl: 2500, hasData: true))
  }
  func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
    completion(context.isPreview ? placeholder(in: context) : Entry(date: .now, data: .load()))
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
    // Gece yarısı sıfırlansın diye ertesi günün başında yenilenir
    let midnight = Calendar.current.startOfDay(for: .now.addingTimeInterval(86400))
    completion(Timeline(entries: [Entry(date: .now, data: .load())], policy: .after(midnight)))
  }
}

let green = Color(red: 0x1A / 255, green: 0x7F / 255, blue: 0x43 / 255)
let ink = Color(red: 0x1E / 255, green: 0x2A / 255, blue: 0x44 / 255)
let muted = Color(red: 0x6B / 255, green: 0x76 / 255, blue: 0x90 / 255)
let proteinC = Color(red: 0x5B / 255, green: 0x7F / 255, blue: 0xA6 / 255)
let carbsC = Color(red: 0xAD / 255, green: 0x78 / 255, blue: 0x26 / 255)
let fatC = Color(red: 0xC9 / 255, green: 0x70 / 255, blue: 0x64 / 255)
let track = Color(red: 0xEE / 255, green: 0xF1 / 255, blue: 0xF5 / 255)

func fmt(_ n: Int) -> String {
  let f = NumberFormatter()
  f.numberStyle = .decimal
  f.locale = Locale(identifier: "tr_TR")
  return f.string(from: NSNumber(value: n)) ?? "\(n)"
}

/// Yarım daire: kalan kalori oranı
struct Arc: View {
  let fraction: Double
  var body: some View {
    ZStack {
      Circle().trim(from: 0.5, to: 1).stroke(green.opacity(0.15), style: StrokeStyle(lineWidth: 10, lineCap: .round))
      Circle().trim(from: 0.5, to: 0.5 + 0.5 * max(0, min(1, fraction))).stroke(green, style: StrokeStyle(lineWidth: 10, lineCap: .round))
    }
  }
}

struct MacroBar: View {
  let label: String, value: Int, goal: Int, color: Color
  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(label).font(.system(size: 11)).foregroundStyle(muted)
      Text("\(value)/\(goal) g").font(.system(size: 13, weight: .bold)).foregroundStyle(ink).minimumScaleFactor(0.7).lineLimit(1)
      GeometryReader { g in
        ZStack(alignment: .leading) {
          Capsule().fill(track)
          Capsule().fill(color).frame(width: g.size.width * min(1, Double(value) / Double(goal)))
        }
      }.frame(height: 5)
    }
  }
}

struct SmallView: View {
  let d: DayData
  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text(d.left >= 0 ? "Kalan" : "Aşıldı").font(.system(size: 12, weight: .semibold)).foregroundStyle(muted)
      ZStack {
        Arc(fraction: Double(max(0, d.left)) / Double(d.goal)).padding(.top, 14).padding(.horizontal, 4)
        Text(fmt(abs(d.left))).font(.system(size: 26, weight: .bold)).foregroundStyle(ink).minimumScaleFactor(0.6).padding(.top, 22)
      }
      Text("kcal · \(fmt(d.eaten)) alındı").font(.system(size: 11, weight: .semibold)).foregroundStyle(muted)
    }
  }
}

struct MediumView: View {
  let d: DayData
  var body: some View {
    HStack(spacing: 12) {
      VStack(alignment: .leading, spacing: 8) {
        Text("Bugün").font(.system(size: 12, weight: .semibold)).foregroundStyle(muted)
        HStack(alignment: .firstTextBaseline, spacing: 4) {
          Text(fmt(abs(d.left))).font(.system(size: 30, weight: .bold)).foregroundStyle(ink)
          Text(d.left >= 0 ? "kcal kaldı" : "kcal aşıldı").font(.system(size: 13, weight: .semibold)).foregroundStyle(muted)
        }
        HStack(spacing: 8) {
          MacroBar(label: "Protein", value: d.protein, goal: d.proteinGoal, color: proteinC)
          MacroBar(label: "Karb.", value: d.carbs, goal: d.carbsGoal, color: carbsC)
          MacroBar(label: "Yağ", value: d.fat, goal: d.fatGoal, color: fatC)
        }
      }
      Rectangle().fill(track).frame(width: 1)
      VStack(alignment: .leading, spacing: 8) {
        Text("Su").font(.system(size: 12, weight: .semibold)).foregroundStyle(muted)
        HStack(alignment: .firstTextBaseline, spacing: 2) {
          Text(String(format: "%.1f", Double(d.waterMl) / 1000).replacingOccurrences(of: ".", with: ","))
            .font(.system(size: 22, weight: .bold)).foregroundStyle(ink)
          Text("/ " + String(format: "%.1f", Double(d.waterGoalMl) / 1000).replacingOccurrences(of: ".", with: ",") + " L")
            .font(.system(size: 11, weight: .semibold)).foregroundStyle(muted)
        }
        let glasses = max(1, d.waterGoalMl / 250)
        let full = min(glasses, d.waterMl / 250)
        LazyVGrid(columns: Array(repeating: GridItem(.fixed(10), spacing: 3), count: 5), spacing: 3) {
          ForEach(0..<glasses, id: \.self) { i in
            RoundedRectangle(cornerRadius: 2).fill(i < full ? proteinC : track).frame(width: 10, height: 13)
          }
        }
      }.frame(width: 84)
    }
  }
}

struct WidgetView: View {
  @Environment(\.widgetFamily) var family
  let entry: Entry
  var body: some View {
    switch family {
    case .systemMedium:
      MediumView(d: entry.data).containerBackground(.white, for: .widget)
    case .accessoryCircular:
      Gauge(value: Double(max(0, entry.data.left)), in: 0...Double(entry.data.goal)) {
        Text("kcal")
      } currentValueLabel: {
        Text("\(max(0, entry.data.left))").minimumScaleFactor(0.5)
      }
      .gaugeStyle(.accessoryCircular)
      .containerBackground(.clear, for: .widget)
    case .accessoryRectangular:
      VStack(alignment: .leading) {
        Text("Kalan \(fmt(max(0, entry.data.left))) kcal").font(.headline)
        Text("\(fmt(entry.data.eaten)) alındı · su \(String(format: "%.1f", Double(entry.data.waterMl) / 1000)) L").font(.caption)
      }.containerBackground(.clear, for: .widget)
    default:
      SmallView(d: entry.data).containerBackground(.white, for: .widget)
    }
  }
}

struct KaloriWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "KaloriWidget", provider: Provider()) { entry in
      WidgetView(entry: entry)
    }
    .configurationDisplayName("Kalori")
    .description("Kalan kalori, makrolar ve su.")
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
  }
}

@main
struct KaloriWidgetBundle: WidgetBundle {
  var body: some Widget {
    KaloriWidget()
  }
}
