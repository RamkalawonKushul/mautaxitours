require "test_helper"

class Api::V1::Admin::BookingsControllerTest < ActionDispatch::IntegrationTest
  setup do
    admin = AdminUser.create!(
      email: "booking-admin@example.com",
      password: "a-secure-test-password-123"
    )
    token = Rails.application.message_verifier(:admin_session).generate(
      { admin_user_id: admin.id }, expires_in: 12.hours
    )
    @headers = { "Authorization" => "Bearer #{token}" }
    @booking = Booking.create!(
      customer_name: "Test Customer",
      customer_email: "customer@example.com",
      travel_date: Date.current + 10.days,
      total_cents: 50_000,
      currency: "EUR"
    )
  end

  test "administrator can reject an unpaid booking" do
    patch "/api/v1/admin/bookings/#{@booking.id}",
          params: { booking: { status: "rejected" } },
          headers: @headers,
          as: :json

    assert_response :success
    assert_equal "rejected", @booking.reload.status
  end

  test "rejected bookings can be filtered in the CRM" do
    @booking.update!(status: "rejected")

    get "/api/v1/admin/bookings",
        params: { status: "rejected" },
        headers: @headers,
        as: :json

    assert_response :success
    assert_equal [@booking.reference], response.parsed_body.map { |row| row.fetch("reference") }
  end

  test "administrator cannot reject a booking with a recorded payment" do
    @booking.update!(payment_status: "paid")

    patch "/api/v1/admin/bookings/#{@booking.id}",
          params: { booking: { status: "rejected" } },
          headers: @headers,
          as: :json

    assert_response :unprocessable_entity
    assert_equal "pending", @booking.reload.status
  end

  test "rejected bookings are excluded from booking value reports" do
    Booking.create!(
      customer_name: "Rejected Customer",
      customer_email: "rejected@example.com",
      travel_date: Date.current + 12.days,
      total_cents: 200_000,
      currency: "EUR",
      status: "rejected"
    )

    get "/api/v1/admin/reports", headers: @headers, as: :json

    assert_response :success
    eur_total = response.parsed_body.fetch("booking_value_by_currency")
                            .find { |row| row.fetch("currency") == "EUR" }
    assert_equal 50_000, eur_total.fetch("total_cents")
  end
end
