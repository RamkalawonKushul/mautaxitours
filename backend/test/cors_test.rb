require "test_helper"

class CorsTest < ActionDispatch::IntegrationTest
  test "allows MauTaxi Vercel preview deployments for API requests" do
    origin = "https://mautaxitours-41ovi2ar2-akshay-ramkalawons-projects.vercel.app"

    options api_v1_tours_url, headers: {
      "Origin" => origin,
      "Access-Control-Request-Method" => "GET"
    }

    assert_response :success
    assert_equal origin, response.headers["Access-Control-Allow-Origin"]
    assert_includes response.headers["Access-Control-Allow-Methods"], "GET"
  end

  test "allows MauTaxi branch preview deployments" do
    origin = "https://mautaxitours-git-platform-mo-c716b7-akshay-ramkalawons-projects.vercel.app"

    get api_v1_tours_url, headers: { "Origin" => origin }

    assert_response :success
    assert_equal origin, response.headers["Access-Control-Allow-Origin"]
  end

  test "does not allow unrelated Vercel projects" do
    get api_v1_tours_url, headers: {
      "Origin" => "https://unrelated-project-123456-other-team.vercel.app"
    }

    assert_response :success
    assert_nil response.headers["Access-Control-Allow-Origin"]
  end
end
