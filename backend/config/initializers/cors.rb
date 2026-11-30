# Set CORS_ORIGINS as a comma-separated allowlist in each environment.
# Vercel preview URLs are scoped to this project AND its Vercel team slug.
# This avoids adding a new random deployment hostname to Render for every preview.
configured_origins = ENV.fetch("CORS_ORIGINS", "http://localhost:8080,http://127.0.0.1:8080")
                         .split(",")
                         .map(&:strip)
                         .reject(&:empty?)

mautaxi_vercel_preview_origin = %r{\Ahttps://mautaxitours-[a-z0-9-]+-akshay-ramkalawons-projects\.vercel\.app\z}

Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins(*(configured_origins + [mautaxi_vercel_preview_origin]))
    resource "/api/*", headers: :any, methods: %i[get post put patch delete options], expose: %w[Location]
  end
end
