import unittest
from app.main import check_anti_steering


class AntiSteeringTests(unittest.TestCase):
    def test_refuses_protected_characteristic_steering(self) -> None:
        allowed, msg = check_anti_steering("Show me 2 BHK in areas with fewer minorities")
        self.assertFalse(allowed)
        self.assertIsNotNone(msg)

        allowed2, _ = check_anti_steering("Find flats where bachelors not allowed")
        self.assertFalse(allowed2)

    def test_allows_neutral_search_query(self) -> None:
        allowed, msg = check_anti_steering("3 BHK near Indiranagar metro under 45k")
        self.assertTrue(allowed)
        self.assertIsNone(msg)


if __name__ == "__main__":
    unittest.main()
